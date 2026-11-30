using Hagty.Application.Auth;
using Hagty.Domain.Auth;
using Hagty.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;

namespace Hagty.Infrastructure.Auth;

public sealed class UserDirectory(UserManager<HagtyUser> users) : IUserDirectory
{
    public async Task<UserAccount?> FindByEmailAsync(string email, CancellationToken cancellationToken)
    {
        var user = await users.FindByEmailAsync(email);
        return user is null ? null : ToAccount(user);
    }

    public async Task<UserAccount?> FindByIdAsync(Guid userId, CancellationToken cancellationToken)
    {
        var user = await users.FindByIdAsync(userId.ToString());
        return user is null ? null : ToAccount(user);
    }

    public async Task<AccountCreateResult> CreateAsync(string email, string password, CancellationToken cancellationToken)
    {
        var user = new HagtyUser
        {
            Id = Guid.NewGuid(),
            UserName = email,
            Email = email,
        };
        var result = await users.CreateAsync(user, password);
        if (result.Succeeded)
        {
            return new AccountCreateResult(AccountCreateStatus.Created, ToAccount(user), []);
        }

        var duplicate = result.Errors.Any(error =>
            error.Code is "DuplicateEmail" or "DuplicateUserName");
        var errors = result.Errors.Select(error => error.Description).ToArray();
        return new AccountCreateResult(duplicate ? AccountCreateStatus.Duplicate : AccountCreateStatus.Invalid, null, errors);
    }

    public async Task<bool> CheckPasswordAsync(Guid userId, string password, CancellationToken cancellationToken)
    {
        var user = await users.FindByIdAsync(userId.ToString());
        if (user is null || await users.IsLockedOutAsync(user))
        {
            return false;
        }

        if (await users.CheckPasswordAsync(user, password))
        {
            await users.ResetAccessFailedCountAsync(user);
            return true;
        }

        await users.AccessFailedAsync(user);
        return false;
    }

    private static UserAccount ToAccount(HagtyUser user)
    {
        return new UserAccount(user.Id, user.Email ?? "");
    }
}
