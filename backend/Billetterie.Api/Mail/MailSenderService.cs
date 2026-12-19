using Billetterie.Application.Interfaces;

namespace Billetterie.Api.Mail
{
    public class MailSenderService : BackgroundService
    {
        private const int TentativesMax = 3;

        // Attente après chaque échec. Avec 3 tentatives, seules les deux premières valeurs
        // servent ; la troisième s'appliquerait si TentativesMax passait à 4.
        private static readonly TimeSpan[] Attentes =
        [
            TimeSpan.FromSeconds(2),
            TimeSpan.FromSeconds(5),
            TimeSpan.FromSeconds(10)
        ];

        private readonly IMailQueue _file;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<MailSenderService> _logger;

        public MailSenderService(IMailQueue file, IServiceScopeFactory scopeFactory, ILogger<MailSenderService> logger)
        {
            _file = file;
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            try
            {
                await foreach (var mail in _file.LireAsync(stoppingToken))
                {
                    await EnvoyerAvecTentativesAsync(mail, stoppingToken);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                // Arrêt normal de l'application : rien à faire.
            }
        }

        private async Task EnvoyerAvecTentativesAsync(MailEnAttente mail, CancellationToken stoppingToken)
        {
            for (var tentative = 1; tentative <= TentativesMax; tentative++)
            {
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var service = scope.ServiceProvider.GetRequiredService<IMailService>();

                    await service.SendEmailAsync(mail.Destinataire, mail.Objet, mail.CorpsHtml, mail.Images, stoppingToken);
                    return;
                }
                // Une annulation qui ne vient pas de l'arrêt (ex. délai SMTP dépassé) est un échec comme un autre.
                catch (Exception ex) when (ex is not OperationCanceledException || !stoppingToken.IsCancellationRequested)
                {
                    // RGPD : on ne logge que le type de l'exception, car les messages SMTP peuvent contenir l'adresse du destinataire.
                    if (tentative == TentativesMax)
                    {
                        _logger.LogError("Mail abandonné après {Tentatives} tentatives (objet : {Objet}, erreur : {TypeErreur}).", tentative, mail.Objet, ex.GetType().Name);
                        return;
                    }

                    _logger.LogWarning("Échec d'envoi du mail, tentative {Tentative}/{TentativesMax} (objet : {Objet}, erreur : {TypeErreur}).", tentative, TentativesMax, mail.Objet, ex.GetType().Name);
                }

                await Task.Delay(Attentes[tentative - 1], stoppingToken);
            }
        }
    }
}
