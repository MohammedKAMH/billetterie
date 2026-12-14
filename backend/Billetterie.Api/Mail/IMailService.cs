namespace Billetterie.Api.Mail
{
    public interface IMailService
    {
        Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default);
    }
}
