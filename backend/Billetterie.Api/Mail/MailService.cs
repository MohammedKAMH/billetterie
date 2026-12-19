using MailKit.Security;
using MailKit.Net.Smtp;
using Microsoft.Extensions.Options;
using MimeKit;
using MailKit;
using Billetterie.Application.Interfaces;

namespace Billetterie.Api.Mail
{
        public class MailService : IMailService
        {
            private readonly MailSettings _settings;

            public MailService(IOptions<MailSettings> settings)
            {
                _settings = settings.Value;
            }

            public async Task SendEmailAsync(string toEmail, string subject, string htmlBody, IReadOnlyList<ImageIntegree>? images = null, CancellationToken cancellationToken = default)
            {
                var email = new MimeMessage();
                email.From.Add(new MailboxAddress(_settings.SenderName, _settings.SenderEmail));
                email.To.Add(MailboxAddress.Parse(toEmail));
                email.Subject = subject;

                var builder = new BodyBuilder
                {
                    HtmlBody = htmlBody
                };

                // Images référencées dans le HTML par <img src="cid:...">.
                if (images is not null)
                {
                    foreach (var image in images)
                    {
                        var ressource = builder.LinkedResources.Add($"{image.ContentId}.png", image.Png, new ContentType("image", "png"));
                        ressource.ContentId = image.ContentId;
                    }
                }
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
