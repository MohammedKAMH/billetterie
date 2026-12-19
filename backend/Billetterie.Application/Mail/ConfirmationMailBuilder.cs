using Billetterie.Application.Interfaces;
using Billetterie.Domain.Entities;
using Microsoft.Extensions.Configuration;
using QRCoder;
using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;

namespace Billetterie.Application.Mail
{
    public partial class ConfirmationMailBuilder
    {
        // Page du front qui affiche les billets : à changer ici quand /mes-billets existera.
        private const string CheminBillets = "/mes-reservations";

        private static readonly CultureInfo Francais = CultureInfo.GetCultureInfo("fr-FR");

        private static readonly string GabaritPage = LireGabarit("confirmation.html");
        private static readonly string GabaritBillet = LireGabarit("billet-ligne.html");
        // Logo en PNG : les clients mail n'affichent pas les SVG. Il part en image intégrée (cid:logo).
        private static readonly byte[] LogoPng = LireOctets("logo-parterre.png");

        private readonly IConfiguration _configuration;

        public ConfirmationMailBuilder(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        // La réservation doit être chargée avec son utilisateur, ses billets, leur type et l'événement.
        public (string Objet, string CorpsHtml, IReadOnlyList<ImageIntegree> Images) Construire(Reservation reservation)
        {
            var evenement = reservation.Billets.First().TypeBillet.Evenement;

            // L'objet est du texte brut : il ne s'encode pas en HTML, contrairement au corps.
            var objet = $"Vos billets : {evenement.Titre}";

            // Un QR code par billet, en image intégrée (les images « data: » sont bloquées par de nombreux
            // clients mail, et un service externe verrait les codes). Le code reste écrit sous le QR.
            var images = new List<ImageIntegree> { new("logo", LogoPng) };
            var lignes = reservation.Billets.Select((billet, index) =>
            {
                var contentId = $"qr{index + 1}";
                images.Add(new ImageIntegree(contentId, GenererQrCode(billet.CodeUnique)));
                return Remplir(GabaritBillet, new()
                {
                    ["TYPE"] = Encoder(billet.TypeBillet.Nom),
                    ["CODE"] = Encoder(billet.CodeUnique),
                    ["CID"] = contentId,
                });
            }).ToList();

            var corps = Remplir(GabaritPage, new()
            {
                ["OBJET"] = Encoder(objet),
                ["SALUTATION"] = Encoder(ConstruireSalutation(reservation.Utilisateur.Prenom)),
                ["TITRE"] = Encoder(evenement.Titre),
                ["DATE"] = Encoder(FormaterDate(evenement.DateDebut)),
                ["LIEU"] = Encoder(evenement.Lieu),
                ["URL_BILLETS"] = Encoder($"{_configuration["Front:BaseUrl"]?.TrimEnd('/')}{CheminBillets}"),
                // Seule valeur non encodée : du HTML construit ci-dessus, dont les variables sont déjà encodées.
                ["BILLETS"] = string.Concat(lignes),
            });

            return (objet, corps, images);
        }

        // PNG noir sur blanc, 8 pixels par module : net à l'écran comme à l'impression.
        private static byte[] GenererQrCode(string code)
        {
            var generateur = new QRCodeGenerator();
            var donnees = generateur.CreateQrCode(code, QRCodeGenerator.ECCLevel.M);
            return new PngByteQRCode(donnees).GetGraphic(8);
        }

        // « utilisateur » est un prénom générique (comptes de test) : on le traite comme absent.
        private static string ConstruireSalutation(string? prenom)
        {
            prenom = prenom?.Trim();
            return string.IsNullOrEmpty(prenom) || prenom.Equals("utilisateur", StringComparison.OrdinalIgnoreCase)
                ? "Bonjour,"
                : $"Bonjour {prenom},";
        }

        // Les dates sont stockées en UTC : on affiche l'heure française.
        private static string FormaterDate(DateTime dateUtc)
        {
            var fuseau = TimeZoneInfo.FindSystemTimeZoneById("Europe/Paris");
            var date = TimeZoneInfo.ConvertTimeFromUtc(dateUtc, fuseau);
            var format = date.Minute == 0 ? "dddd d MMMM yyyy '·' H 'h'" : "dddd d MMMM yyyy '·' H 'h' mm";
            return date.ToString(format, Francais);
        }

        // Remplacement en une seule passe : un titre contenant « {{CODE}} » n'est jamais réinterprété.
        private static string Remplir(string gabarit, Dictionary<string, string> valeurs)
            => Variable().Replace(gabarit, m => valeurs[m.Groups[1].Value]);

        [GeneratedRegex(@"\{\{([A-Z_]+)\}\}")]
        private static partial Regex Variable();

        private static string LireGabarit(string nom)
        {
            using var lecteur = new StreamReader(OuvrirRessource(nom));
            return lecteur.ReadToEnd();
        }

        private static byte[] LireOctets(string nom)
        {
            using var flux = OuvrirRessource(nom);
            using var memoire = new MemoryStream();
            flux.CopyTo(memoire);
            return memoire.ToArray();
        }

        private static Stream OuvrirRessource(string nom)
        {
            var type = typeof(ConfirmationMailBuilder);
            return type.Assembly.GetManifestResourceStream($"{type.Namespace}.Templates.{nom}")
                ?? throw new InvalidOperationException($"Ressource de mail introuvable : {nom}");
        }

        private static string Encoder(string valeur) => WebUtility.HtmlEncode(valeur);
    }
}
