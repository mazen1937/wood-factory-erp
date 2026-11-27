namespace WoodFactoryErp.Desktop;

public static class ApiConnection
{
    public static Uri BaseAddress(string? configured)
    {
        var address = string.IsNullOrWhiteSpace(configured) ? "http://localhost:3000/api/" : configured.Trim();
        if (!Uri.TryCreate(address, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) ||
            !string.IsNullOrEmpty(uri.UserInfo) || !string.IsNullOrEmpty(uri.Query) || !string.IsNullOrEmpty(uri.Fragment))
            throw new InvalidOperationException("WOOD_ERP_API_URL must be an absolute HTTP(S) API URL without credentials, query or fragment.");
        return new Uri(uri.AbsoluteUri.TrimEnd('/') + '/');
    }
}
