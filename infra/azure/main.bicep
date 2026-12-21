// Azure skeleton for the Investigation Suite. NOT deployed yet (planned for week 11 of the roadmap).
// Validate offline:  bicep build infra/azure/main.bicep
//
// Shape: one VNet; Container Apps environment in its own subnet; PostgreSQL Flexible Server with
// NO public endpoint (VNet-integrated + private DNS); secrets in Key Vault, read by a managed identity.
// Only the frontend has external ingress. api and analytics are internal-only, exactly like docker-compose.

targetScope = 'resourceGroup'

@description('Short environment name, e.g. dev / prod.')
@allowed(['dev', 'prod'])
param environmentName string = 'dev'

param location string = resourceGroup().location

@description('Container images (pushed by a future CD workflow).')
param apiImage string
param analyticsImage string
param frontendImage string

@description('Entra ID object id of the person/group that administers Key Vault secrets.')
param keyVaultAdminObjectId string

@secure()
@description('PostgreSQL admin password. Pass from a pipeline secret; never commit a parameters file containing it.')
param postgresAdminPassword string

var prefix = 'invsuite-${environmentName}'
var tags = { project: 'investigation-suite', env: environmentName }

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${prefix}-logs'
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 90
  }
}

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${prefix}-id'
  location: location
  tags: tags
}

resource vnet 'Microsoft.Network/virtualNetworks@2024-05-01' = {
  name: '${prefix}-vnet'
  location: location
  tags: tags
  properties: {
    addressSpace: { addressPrefixes: ['10.40.0.0/16'] }
    subnets: [
      {
        name: 'apps'
        properties: {
          addressPrefix: '10.40.0.0/23'
          delegations: [{ name: 'apps', properties: { serviceName: 'Microsoft.App/environments' } }]
        }
      }
      {
        name: 'postgres'
        properties: {
          addressPrefix: '10.40.2.0/24'
          delegations: [{ name: 'pg', properties: { serviceName: 'Microsoft.DBforPostgreSQL/flexibleServers' } }]
        }
      }
    ]
  }
}

resource pgDns 'Microsoft.Network/privateDnsZones@2024-06-01' = {
  name: '${prefix}.private.postgres.database.azure.com'
  location: 'global'
  tags: tags
}

resource pgDnsLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2024-06-01' = {
  parent: pgDns
  name: 'vnet-link'
  location: 'global'
  properties: {
    virtualNetwork: { id: vnet.id }
    registrationEnabled: false
  }
}

resource postgres 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: '${prefix}-pg'
  location: location
  tags: tags
  sku: { name: 'Standard_B1ms', tier: 'Burstable' }
  properties: {
    version: '17'
    administratorLogin: 'suiteadmin'
    administratorLoginPassword: postgresAdminPassword
    storage: { storageSizeGB: 32 }
    backup: { backupRetentionDays: 14, geoRedundantBackup: 'Disabled' }
    network: {
      delegatedSubnetResourceId: vnet.properties.subnets[1].id
      privateDnsZoneArmResourceId: pgDns.id
      publicNetworkAccess: 'Disabled'
    }
    highAvailability: { mode: 'Disabled' }
  }
  dependsOn: [pgDnsLink]
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: take(replace('${prefix}-kv-${uniqueString(resourceGroup().id)}', '-', ''), 24)
  location: location
  tags: tags
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true // Azure RBAC, not legacy access policies
    enableSoftDelete: true
    enablePurgeProtection: true // a deleted secret can't be purged by an attacker
    publicNetworkAccess: 'Enabled' // TODO(week 11): private endpoint, then Disabled
  }
}

// Built-in role ids
var keyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var keyVaultSecretsOfficer = 'b86a8fe4-44ce-4948-aee5-eccb2c155cd7'

resource appReadsSecrets 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: vault
  name: guid(vault.id, identity.id, keyVaultSecretsUser)
  properties: {
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUser)
  }
}

resource adminManagesSecrets 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: vault
  name: guid(vault.id, keyVaultAdminObjectId, keyVaultSecretsOfficer)
  properties: {
    principalId: keyVaultAdminObjectId
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsOfficer)
  }
}

resource appsEnv 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${prefix}-env'
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
    vnetConfiguration: {
      infrastructureSubnetId: vnet.properties.subnets[0].id
      internal: false
    }
  }
}

// Secrets the apps read from Key Vault by reference (values are created out-of-band, never in this file).
var kvSecrets = [
  { name: 'db-app-connection', secret: 'DbAppConnection' }
  { name: 'analytics-token', secret: 'AnalyticsServiceToken' }
  { name: 'jwt-signing-key', secret: 'JwtSigningKey' }
]

resource api 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${prefix}-api'
  location: location
  tags: tags
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${identity.id}': {} } }
  properties: {
    managedEnvironmentId: appsEnv.id
    configuration: {
      ingress: { external: false, targetPort: 8080, transport: 'http', allowInsecure: false }
      secrets: [for s in kvSecrets: {
        name: s.name
        keyVaultUrl: '${vault.properties.vaultUri}secrets/${s.secret}'
        identity: identity.id
      }]
    }
    template: {
      containers: [
        {
          name: 'api'
          image: apiImage
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'ASPNETCORE_ENVIRONMENT', value: 'Production' }
            { name: 'ConnectionStrings__Postgres', secretRef: 'db-app-connection' }
            { name: 'Analytics__BaseUrl', value: 'http://${prefix}-analytics' }
            { name: 'Analytics__ServiceToken', secretRef: 'analytics-token' }
            { name: 'Jwt__SigningKey', secretRef: 'jwt-signing-key' }
          ]
          probes: [
            { type: 'Liveness', httpGet: { path: '/health/live', port: 8080 } }
            { type: 'Readiness', httpGet: { path: '/health/ready', port: 8080 } }
          ]
        }
      ]
      scale: { minReplicas: 1, maxReplicas: 3 }
    }
  }
  dependsOn: [appReadsSecrets]
}

resource analytics 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${prefix}-analytics'
  location: location
  tags: tags
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${identity.id}': {} } }
  properties: {
    managedEnvironmentId: appsEnv.id
    configuration: {
      ingress: { external: false, targetPort: 8000, transport: 'http', allowInsecure: false }
      secrets: [
        {
          name: 'analytics-token'
          keyVaultUrl: '${vault.properties.vaultUri}secrets/AnalyticsServiceToken'
          identity: identity.id
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'analytics'
          image: analyticsImage
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'ANALYTICS_ENVIRONMENT', value: 'production' }
            { name: 'ANALYTICS_SERVICE_TOKEN', secretRef: 'analytics-token' }
          ]
        }
      ]
      scale: { minReplicas: 0, maxReplicas: 3 }
    }
  }
  dependsOn: [appReadsSecrets]
}

resource frontend 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${prefix}-web'
  location: location
  tags: tags
  properties: {
    managedEnvironmentId: appsEnv.id
    configuration: {
      ingress: { external: true, targetPort: 8080, transport: 'http', allowInsecure: false } // HTTPS only at the edge
    }
    template: {
      containers: [
        {
          name: 'web'
          image: frontendImage
          resources: { cpu: json('0.25'), memory: '0.5Gi' }
        }
      ]
      scale: { minReplicas: 1, maxReplicas: 2 }
    }
  }
}

output frontendUrl string = 'https://${frontend.properties.configuration.ingress.fqdn}'
output postgresHost string = postgres.properties.fullyQualifiedDomainName
output apiInternalName string = api.name
output analyticsInternalName string = analytics.name
