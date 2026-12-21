# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
# Copy project files first so `restore` is cached until dependencies change.
COPY Directory.Build.props Directory.Packages.props InvestigationSuite.slnx ./
COPY src/InvestigationSuite.Core/*.csproj src/InvestigationSuite.Core/
COPY src/InvestigationSuite.Data/*.csproj src/InvestigationSuite.Data/
COPY src/InvestigationSuite.Services/*.csproj src/InvestigationSuite.Services/
COPY src/InvestigationSuite.Api/*.csproj src/InvestigationSuite.Api/
RUN dotnet restore src/InvestigationSuite.Api/InvestigationSuite.Api.csproj
COPY .editorconfig ./
COPY src/ src/
RUN dotnet publish src/InvestigationSuite.Api/InvestigationSuite.Api.csproj -c Release -o /app --no-restore

# ---- Migrator: a self-contained EF Core migration bundle (no SDK, no source in the final image) ----
FROM build AS migrator-build
ARG TARGETARCH
COPY dotnet-tools.json ./
RUN dotnet tool restore \
 && RID=linux-$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && dotnet ef migrations bundle -p src/InvestigationSuite.Data -s src/InvestigationSuite.Data \
      --self-contained -r "$RID" -o /bundle/efbundle

FROM mcr.microsoft.com/dotnet/runtime-deps:10.0-noble-chiseled AS migrator
COPY --from=migrator-build /bundle/efbundle /efbundle
USER 1654
ENTRYPOINT ["/efbundle"]

# ---- API runtime ----
# Chiseled image: no shell, no package manager, non-root by default (UID 1654).
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled-extra AS runtime
WORKDIR /app
COPY --from=build /app .
# Explicit non-root user (the chiseled image's built-in "app" user, UID 1654). Explicit beats implicit for scanners and reviewers.
USER 1654
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "InvestigationSuite.Api.dll"]
