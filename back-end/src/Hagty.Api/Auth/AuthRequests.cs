using System.ComponentModel.DataAnnotations;

namespace Hagty.Api.Auth;

public sealed class CredentialsRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = "";

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = "";
}

public sealed class RefreshRequest
{
    [Required]
    public string RefreshToken { get; set; } = "";
}

public sealed record UserResponse(Guid Id, string Email);

public sealed record AuthResponse(string AccessToken, string RefreshToken, int ExpiresIn, UserResponse User);
