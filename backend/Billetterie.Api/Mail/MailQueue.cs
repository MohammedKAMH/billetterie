using Billetterie.Application.Interfaces;
using System.Threading.Channels;

namespace Billetterie.Api.Mail
{
    public class MailQueue : IMailQueue
    {
        private const int Capacite = 100;

        private readonly Channel<MailEnAttente> _channel;

        public MailQueue(ILogger<MailQueue> logger)
        {
            var options = new BoundedChannelOptions(Capacite)
            {
                // DropOldest plutôt que Wait : avec Wait, une file pleine (SMTP en panne)
                // ferait attendre la requête HTTP qui enfile le mail.
                FullMode = BoundedChannelFullMode.DropOldest,
                SingleReader = true
            };

            // RGPD : on ne logge que l'objet, jamais le destinataire ni le contenu.
            _channel = Channel.CreateBounded<MailEnAttente>(options, mailAbandonne =>
                logger.LogWarning("File de mails pleine : le mail le plus ancien est abandonné (objet : {Objet}).", mailAbandonne.Objet));
        }

        public ValueTask EnfilerAsync(MailEnAttente mail, CancellationToken cancellationToken = default)
        {
            return _channel.Writer.WriteAsync(mail, cancellationToken);
        }

        public IAsyncEnumerable<MailEnAttente> LireAsync(CancellationToken cancellationToken = default)
        {
            return _channel.Reader.ReadAllAsync(cancellationToken);
        }
    }
}
