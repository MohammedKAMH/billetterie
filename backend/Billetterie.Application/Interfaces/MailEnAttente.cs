namespace Billetterie.Application.Interfaces
{
    public record MailEnAttente(string Destinataire, string Objet, string CorpsHtml);
}
