namespace Billetterie.Application.Interfaces
{
    // Image PNG intégrée au mail : le corps HTML la référence par <img src="cid:ContentId">.
    public record ImageIntegree(string ContentId, byte[] Png);

    public record MailEnAttente(string Destinataire, string Objet, string CorpsHtml, IReadOnlyList<ImageIntegree>? Images = null);
}
