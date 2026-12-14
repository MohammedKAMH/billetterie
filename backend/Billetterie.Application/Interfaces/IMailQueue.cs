namespace Billetterie.Application.Interfaces
{
    public interface IMailQueue
    {
        ValueTask EnfilerAsync(MailEnAttente mail, CancellationToken cancellationToken = default);

        IAsyncEnumerable<MailEnAttente> LireAsync(CancellationToken cancellationToken = default);
    }
}
