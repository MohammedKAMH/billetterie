namespace Billetterie.Application.DTOs
{
    /// <summary>Type de billet vu par son organisateur (avec les quantités réservées).</summary>
    public class TypeBilletOrganisateurDto
    {
        public Guid Id { get; set; }
        public string Nom { get; set; } = string.Empty;
        public decimal Prix { get; set; }
        public int QuantiteTotale { get; set; }
        public int QuantiteVendue { get; set; }
    }
}
