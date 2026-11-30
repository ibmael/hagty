using Hagty.Application.Auth;
using Microsoft.Extensions.DependencyInjection;

namespace Hagty.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<IRefreshTokenFactory, RefreshTokenFactory>();
        services.AddScoped<AuthService>();
        return services;
    }
}
