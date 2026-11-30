using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Hagty.Application.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hagty.Api.Auth;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(AuthService auth) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(CredentialsRequest request, CancellationToken cancellationToken)
    {
        var outcome = await auth.RegisterAsync(request.Email, request.Password, cancellationToken);
        return outcome switch
        {
            RegisterOutcome.Created created => StatusCode(StatusCodes.Status201Created, ToResponse(created.Result)),
            RegisterOutcome.Conflict conflict => Problem(
                title: "Account already exists",
                detail: conflict.Detail,
                statusCode: StatusCodes.Status409Conflict),
            RegisterOutcome.Invalid invalid => ValidationProblem(new ValidationProblemDetails(
                new Dictionary<string, string[]> { ["password"] = invalid.Errors.ToArray() })),
            _ => throw new InvalidOperationException("Unexpected registration result."),
        };
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(CredentialsRequest request, CancellationToken cancellationToken)
    {
        var outcome = await auth.LoginAsync(request.Email, request.Password, cancellationToken);
        return outcome switch
        {
            LoginOutcome.Success success => Ok(ToResponse(success.Result)),
            LoginOutcome.InvalidCredentials => Problem(
                title: "Invalid credentials",
                detail: "Invalid email or password.",
                statusCode: StatusCodes.Status401Unauthorized),
            _ => throw new InvalidOperationException("Unexpected login result."),
        };
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(RefreshRequest request, CancellationToken cancellationToken)
    {
        var outcome = await auth.RefreshAsync(request.RefreshToken, cancellationToken);
        return outcome switch
        {
            RefreshOutcome.Success success => Ok(ToResponse(success.Result)),
            RefreshOutcome.Invalid => Problem(
                title: "Invalid refresh token",
                detail: "The refresh token is expired, revoked, or unknown.",
                statusCode: StatusCodes.Status401Unauthorized),
            _ => throw new InvalidOperationException("Unexpected refresh result."),
        };
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout(RefreshRequest request, CancellationToken cancellationToken)
    {
        await auth.LogoutAsync(request.RefreshToken, cancellationToken);
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me(CancellationToken cancellationToken)
    {
        var subject = User.FindFirstValue(JwtRegisteredClaimNames.Sub);
        if (!Guid.TryParse(subject, out var userId))
        {
            return Unauthorized();
        }

        var account = await auth.GetAccountAsync(userId, cancellationToken);
        if (account is null)
        {
            return Unauthorized();
        }

        return Ok(new UserResponse(account.Id, account.Email));
    }

    private static AuthResponse ToResponse(AuthResult result)
    {
        return new AuthResponse(
            result.AccessToken,
            result.RefreshToken,
            result.ExpiresIn,
            new UserResponse(result.User.Id, result.User.Email));
    }
}
