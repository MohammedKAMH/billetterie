using Billetterie.Application.Interfaces;

namespace Billetterie.Api.Mail
{
    public interface IMailService
    {
        Task SendEmailAsync(string toEmail, string subject, string htmlBody, IReadOnlyList<ImageIntegree>? images = null, CancellationToken cancellationToken = default);
    }
}
