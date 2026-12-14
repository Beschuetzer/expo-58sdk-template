using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.RegularExpressions;

var builder = DistributedApplication.CreateBuilder(args);

const int apiPort = 4200;
const int grafanaPort = 3000;
const int otlpHttpPort = 4318;
const int identityServerPort = 3100;
const string appEnvironment = "development";
const string defaultBetaAuthIssuerBaseUrl = "https://identity-beta.adammajor.com";
const string defaultBetaAuthClientId = "client_ASCACaC-QT2cM8DmF2IroxFe";
const string defaultLocalAuthClientId = "client_expo_development";
const string defaultBetaOAuthScheme = "exposdk58template";
const string defaultLocalOAuthScopes =
    "openid profile email offline_access";
const string defaultBetaOAuthScopes =
    "openid profile email offline_access relationships:read relationships:create relationships:invite relationships:accept-invite payment-requests:read payment-requests:write";

var useLocalIdentityServerParameter =
    builder.AddParameter("useLocalIdentityServer", "true");
var useLocalIdentityServerParameterValue =
    await useLocalIdentityServerParameter.Resource.GetValueAsync(CancellationToken.None);
var localIpv4Address = new Lazy<string>(GetLocalIpv4Address);
var configuredAuthIssuerBaseUrl =
    builder.Configuration["AUTH_ISSUER_BASE_URL"]?.Trim();
var configuredLocalIdentityServer =
    builder.Configuration["USE_LOCAL_IDENTITY_SERVER"]?.Trim();
var useLocalIdentityServer = string.IsNullOrWhiteSpace(configuredLocalIdentityServer)
    ? string.IsNullOrWhiteSpace(configuredAuthIssuerBaseUrl)
        ? bool.Parse(
            useLocalIdentityServerParameterValue
                ?? throw new InvalidOperationException(
                    "The useLocalIdentityServer parameter must be set to 'true' or 'false'."))
        : false
    : bool.Parse(configuredLocalIdentityServer);
var defaultIssuerBaseUrl = useLocalIdentityServer
    ? $"http://{localIpv4Address.Value}:{identityServerPort}"
    : defaultBetaAuthIssuerBaseUrl;
var authIssuerBaseUrl = string.IsNullOrWhiteSpace(configuredAuthIssuerBaseUrl)
    ? defaultIssuerBaseUrl
    : configuredAuthIssuerBaseUrl.TrimEnd('/');
var configuredAuthAudience = builder.Configuration["AUTH_AUDIENCE"]?.Trim();
var authAudience = string.IsNullOrWhiteSpace(configuredAuthAudience)
    ? $"{authIssuerBaseUrl}/resources/api"
    : configuredAuthAudience;
var configuredAuthClientId = builder.Configuration["AUTH_CLIENT_ID"]?.Trim();
var authClientId = string.IsNullOrWhiteSpace(configuredAuthClientId)
    ? useLocalIdentityServer
        ? defaultLocalAuthClientId
        : defaultBetaAuthClientId
    : configuredAuthClientId;
var authRequiredScopes = builder.Configuration["AUTH_REQUIRED_SCOPES"] ?? "";
var apiLogLevel = builder.Configuration["LOG_LEVEL"] ?? "debug";
var mobileLogLevel = builder.Configuration["EXPO_PUBLIC_LOG_LEVEL"] ?? "debug";
var corsOrigin =
    builder.Configuration["CORS_ORIGIN"] ?? "http://localhost:8081";
var configuredOAuthScopes =
    builder.Configuration["EXPO_PUBLIC_OAUTH_SCOPES"]?.Trim();
var oauthScopes = string.IsNullOrWhiteSpace(configuredOAuthScopes)
    ? useLocalIdentityServer
        ? defaultLocalOAuthScopes
        : defaultBetaOAuthScopes
    : configuredOAuthScopes;
var configuredOAuthScheme =
    builder.Configuration["EXPO_PUBLIC_OAUTH_SCHEME"]?.Trim();
var oauthScheme = string.IsNullOrWhiteSpace(configuredOAuthScheme)
    ? useLocalIdentityServer
        ? GetMobileOAuthScheme()
        : defaultBetaOAuthScheme
    : configuredOAuthScheme;
var apiPortValue = apiPort.ToString();
var identityServerPortValue = identityServerPort.ToString();
var configuredOtlpLogsEndpoint =
    builder.Configuration["OTEL_EXPORTER_OTLP_LOGS_ENDPOINT"]?.Trim();
var configuredOtlpEndpoint =
    builder.Configuration["OTEL_EXPORTER_OTLP_ENDPOINT"]?.Trim();
var otlpEndpoint = string.IsNullOrWhiteSpace(configuredOtlpEndpoint)
    ? $"http://localhost:{otlpHttpPort}"
    : configuredOtlpEndpoint.TrimEnd('/');
var otlpLogsEndpoint = string.IsNullOrWhiteSpace(configuredOtlpLogsEndpoint)
    ? $"{otlpEndpoint}/v1/logs"
    : configuredOtlpLogsEndpoint;
var configuredMobileApiUrl =
    builder.Configuration["EXPO_PUBLIC_API_URL"]?.Trim();
var mobileApiUrl = string.IsNullOrWhiteSpace(configuredMobileApiUrl)
    ? $"http://{localIpv4Address.Value}:{apiPortValue}"
    : configuredMobileApiUrl.TrimEnd('/');

var shouldSeedData = builder.AddParameter("seedData", "true");
// Node/Prisma cannot trust Aspire's local MongoDB developer certificate.
#pragma warning disable ASPIRECERTIFICATES001, ASPIREMONGODB001
var mongo = builder.AddMongoDB("mongo")
    .WithoutHttpsCertificate()
    .WithReplicaSet()
    .WithDataVolume("expoSDK58-template-data")
    .WithLifetime(ContainerLifetime.Persistent);
#pragma warning restore ASPIRECERTIFICATES001, ASPIREMONGODB001

var database = mongo.AddDatabase("expoSDK58-template-dev", "expoSDK58-template_dev");
var identityDatabase = useLocalIdentityServer
    ? mongo.AddDatabase("identity-server-db", "identity_server")
    : null;
var identityClientScopes = oauthScopes
    .Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries)
    .Append("offline_access")
    .Distinct(StringComparer.Ordinal)
    .ToArray();
var localIdentityClientRegistration = JsonSerializer.Serialize(new[]
{
    new
    {
        client_id = authClientId,
        client_name = "Expo SDK 58 Template (local)",
        application_type = "native",
        redirect_uris = new[] { $"{oauthScheme}://oauth/callback" },
        post_logout_redirect_uris = new[] { $"{oauthScheme}://oauth/logout" },
        grant_types = new[] { "authorization_code", "refresh_token" },
        response_types = new[] { "code" },
        scope = string.Join(" ", identityClientScopes),
        token_endpoint_auth_method = "none",
    },
});
var identityServerSupportedScopes = string.Join(",", identityClientScopes);
var configuredIdentityServerLogLevel =
    builder.Configuration["IDENTITY_SERVER_LOG_LEVEL"]?.Trim();
var identityServer = identityDatabase is null
    ? null
    : builder.AddExecutable(
            "identity-server",
            "npm",
            "../apps/identity-server",
            "run",
            "dev")
        .WithHttpEndpoint(
            port: identityServerPort,
            targetPort: identityServerPort,
            name: "http",
            isProxied: false)
        .WithHttpHealthCheck("/health/ready")
        .WithEnvironment("NODE_ENV", appEnvironment)
        .WithEnvironment("HOST", "0.0.0.0")
        .WithEnvironment("PORT", identityServerPortValue)
        .WithEnvironment("ISSUER", authIssuerBaseUrl)
        .WithEnvironment("DEV_AUTO_ISSUER", "false")
        .WithEnvironment("LOG_LEVEL", string.IsNullOrWhiteSpace(configuredIdentityServerLogLevel)
            ? "info"
            : configuredIdentityServerLogLevel)
        .WithEnvironment("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT", otlpLogsEndpoint)
        .WithEnvironment("DATABASE_PROVIDER", "mongodb")
        .WithEnvironment("DATABASE_URL", identityDatabase.Resource.ConnectionStringExpression)
        .WithEnvironment("SUPPORTED_SCOPES", identityServerSupportedScopes)
        .WithEnvironment("CLIENTS_JSON", localIdentityClientRegistration)
        .WithEnvironment("EMAIL_API_KEY", "")
        .WithEnvironment("EMAIL_FROM", "local@identity-server.test")
        .WithEnvironment("LOCAL_EMAIL_CAPTURE_ENABLED", "true")
        .WithReference(identityDatabase)
        .WaitFor(identityDatabase);

var grafana = builder.AddContainer("grafana", "grafana/otel-lgtm", "latest")
    .WithHttpEndpoint(
        port: grafanaPort,
        targetPort: grafanaPort,
        name: "http",
        isProxied: false
    )
    .WithHttpEndpoint(
        port: otlpHttpPort,
        targetPort: otlpHttpPort,
        name: "otlp-http",
        isProxied: false
    );

if (identityServer is not null)
{
    identityServer.WaitFor(grafana);
}

var api = builder.AddExecutable("api", "npm", "../apps/api", "run", "start:dev")
    .WithHttpEndpoint(port: apiPort, targetPort: apiPort, name: "http", isProxied: false)
    .WithEnvironment("NODE_ENV", appEnvironment)
    .WithEnvironment("HOST", "0.0.0.0")
    .WithEnvironment("PORT", apiPortValue)
    .WithEnvironment("LOG_LEVEL", apiLogLevel)
    .WithEnvironment("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT", otlpLogsEndpoint)
    .WithEnvironment("CORS_ORIGIN", corsOrigin)
    .WithEnvironment("AUTH_ISSUER_BASE_URL", authIssuerBaseUrl)
    .WithEnvironment("AUTH_AUDIENCE", authAudience)
    .WithEnvironment("AUTH_CLIENT_ID", authClientId)
    .WithEnvironment("AUTH_REQUIRED_SCOPES", authRequiredScopes)
    .WithEnvironment("DATABASE_URL", database.Resource.ConnectionStringExpression)
    .WithReference(database)
    .WaitFor(database)
    .WaitFor(grafana);

if (identityServer is not null)
{
    api.WaitFor(identityServer);
}

var mobile = builder.AddExecutable(
        "mobile",
        "npm",
        "../apps/mobile",
        "run",
        "apphost:dev"
    )
    .WithEnvironment("EXPO_PUBLIC_ENV", appEnvironment)
    .WithEnvironment("EXPO_PUBLIC_API_URL", mobileApiUrl)
    .WithEnvironment("EXPO_PUBLIC_LOG_LEVEL", mobileLogLevel)
    .WithEnvironment("EXPO_PUBLIC_OTEL_LOG_RELAY_ENABLED", "true")
    .WithEnvironment("EXPO_PUBLIC_IDP_URL", authIssuerBaseUrl)
    .WithEnvironment("EXPO_PUBLIC_OAUTH_AUDIENCE", authAudience)
    .WithEnvironment("EXPO_PUBLIC_OAUTH_CLIENT_ID", authClientId)
    .WithEnvironment("EXPO_PUBLIC_OAUTH_SCOPES", oauthScopes)
    .WithEnvironment("EXPO_PUBLIC_OAUTH_SCHEME", oauthScheme)
    .WithTerminal();

if (identityServer is not null)
{
    mobile.WaitFor(identityServer);
}

if (await shouldSeedData.Resource.GetValueAsync(CancellationToken.None) == "true")
{
    var seed = builder.AddExecutable(
            "seed-dev",
            "npm",
            "../apps/api",
            "run",
            "prisma:seed:dev")
        .WithEnvironment("NODE_ENV", appEnvironment)
        .WithEnvironment("SEED_DEVELOPMENT_DATA", "true")
        .WithEnvironment(
            "SEED_DEVELOPMENT_USER_ID",
            builder.Configuration["SEED_DEVELOPMENT_USER_ID"] ?? "")
        .WithEnvironment("DATABASE_URL", database.Resource.ConnectionStringExpression)
        .WaitFor(database);

    api.WaitForCompletion(seed);

    if (identityServer is not null && identityDatabase is not null)
    {
        var configuredSeedPassword = builder.Configuration["SEED_DEVELOPMENT_PASSWORD"];
        var configuredSeedUserId = builder.Configuration["SEED_DEVELOPMENT_USER_ID"];
        var identitySeed = builder.AddExecutable(
                "seed-identity-server",
                "npm",
                "../apps/identity-server",
                "run",
                "seed:dev")
            .WithEnvironment("NODE_ENV", appEnvironment)
            .WithEnvironment("SEED_DEVELOPMENT_DATA", "true")
            .WithEnvironment("DATABASE_PROVIDER", "mongodb")
            .WithEnvironment("DATABASE_URL", identityDatabase.Resource.ConnectionStringExpression)
            .WithReference(identityDatabase);

        if (!string.IsNullOrWhiteSpace(configuredSeedPassword))
        {
            identitySeed.WithEnvironment("SEED_DEVELOPMENT_PASSWORD", configuredSeedPassword);
        }

        if (!string.IsNullOrWhiteSpace(configuredSeedUserId))
        {
            identitySeed.WithEnvironment("SEED_DEVELOPMENT_USER_ID", configuredSeedUserId);
        }

        identitySeed
            .WaitFor(identityDatabase)
            .WaitFor(identityServer);

        api.WaitForCompletion(identitySeed);
        mobile.WaitForCompletion(identitySeed);
    }
}

builder.Build().Run();

static string GetLocalIpv4Address()
{
    var networkInterfaces = NetworkInterface.GetAllNetworkInterfaces()
        .Where(networkInterface =>
            networkInterface.OperationalStatus == OperationalStatus.Up
            && networkInterface.NetworkInterfaceType is not NetworkInterfaceType.Loopback
            and not NetworkInterfaceType.Tunnel
            && !IsVirtualInterface(networkInterface))
        .OrderByDescending(IsWifiInterface);

    foreach (var networkInterface in networkInterfaces)
    {
        foreach (var address in networkInterface.GetIPProperties().UnicastAddresses)
        {
            var ipAddress = address.Address;
            if (
                ipAddress.AddressFamily == AddressFamily.InterNetwork
                && !IPAddress.IsLoopback(ipAddress)
                && !IsLinkLocalIpv4Address(ipAddress)
            )
            {
                return ipAddress.ToString();
            }
        }
    }

    throw new InvalidOperationException(
        "Could not determine a LAN IPv4 address. Set EXPO_PUBLIC_API_URL in AppHost configuration; when using local identity, also set AUTH_ISSUER_BASE_URL."
    );
}

static string GetMobileOAuthScheme()
{
    DirectoryInfo? directory = new(AppContext.BaseDirectory);
    string? mobileAppConfigPath = null;
    while (directory is not null)
    {
        var candidatePath = Path.Combine(
            directory.FullName,
            "apps",
            "mobile",
            "app.json");
        if (File.Exists(candidatePath))
        {
            mobileAppConfigPath = candidatePath;
            break;
        }

        directory = directory.Parent;
    }

    if (mobileAppConfigPath is null)
    {
        throw new FileNotFoundException(
            "Could not locate apps/mobile/app.json above the AppHost output directory.");
    }

    using var appConfig = JsonDocument.Parse(File.ReadAllText(mobileAppConfigPath));
    if (
        !appConfig.RootElement.TryGetProperty("expo", out var expoConfig)
        || expoConfig.ValueKind != JsonValueKind.Object
        || !expoConfig.TryGetProperty("scheme", out var schemeElement)
    )
    {
        throw new InvalidOperationException(
            "apps/mobile/app.json must define expo.scheme for OAuth redirects.");
    }

    if (schemeElement.ValueKind == JsonValueKind.String)
    {
        var scheme = schemeElement.GetString();
        if (!string.IsNullOrWhiteSpace(scheme))
        {
            return scheme;
        }
    }
    else if (schemeElement.ValueKind == JsonValueKind.Array)
    {
        foreach (var item in schemeElement.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.String)
            {
                continue;
            }

            var scheme = item.GetString();
            if (!string.IsNullOrWhiteSpace(scheme))
            {
                return scheme;
            }
        }
    }

    throw new InvalidOperationException(
        "apps/mobile/app.json must define a non-empty expo.scheme for OAuth redirects.");
}

static bool IsWifiInterface(NetworkInterface networkInterface)
{
    return networkInterface.NetworkInterfaceType == NetworkInterfaceType.Wireless80211
        || Regex.IsMatch(
            networkInterface.Name,
            @"^(wi-?fi|wireless|wlan)",
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant
        );
}

static bool IsVirtualInterface(NetworkInterface networkInterface)
{
    return Regex.IsMatch(
        $"{networkInterface.Name} {networkInterface.Description}",
        @"(virtual|vEthernet|wsl|hyper-v|docker|vmware|virtualbox|loopback|tailscale|zerotier|vpn|tun\d*|tap\d*|bridge)",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant
    );
}

static bool IsLinkLocalIpv4Address(IPAddress address)
{
    var bytes = address.GetAddressBytes();
    return bytes[0] == 169 && bytes[1] == 254;
}
