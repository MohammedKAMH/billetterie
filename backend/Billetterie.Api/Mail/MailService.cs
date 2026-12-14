using MailKit.Security;
using MailKit.Net.Smtp;
using Microsoft.Extensions.Options;
using MimeKit;
using MailKit;

namespace Billetterie.Api.Mail
{
        public class MailService : IMailService
        {
            private readonly MailSettings _settings;

            public MailService(IOptions<MailSettings> settings)
            {
                _settings = settings.Value;
            }

            public async Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default)
            {
                var email = new MimeMessage();
                email.From.Add(new MailboxAddress(_settings.SenderName, _settings.SenderEmail));
                email.To.Add(MailboxAddress.Parse(toEmail));
                email.Subject = subject;

                var builder = new BodyBuilder
                {
                    HtmlBody = htmlBody
                };
                email.Body = builder.ToMessageBody();

                using var smtp = new SmtpClient();

                var socketOptions = _settings.UseSsl ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.Auto;

                await smtp.ConnectAsync(_settings.Host, _settings.Port, socketOptions, cancellationToken);

                if (!string.IsNullOrEmpty(_settings.UserName))
                {
                    await smtp.AuthenticateAsync(_settings.UserName, _settings.Password ?? "", cancellationToken);
                }

                await smtp.SendAsync(email, cancellationToken);
                await smtp.DisconnectAsync(true, cancellationToken);
            }
        }

}
