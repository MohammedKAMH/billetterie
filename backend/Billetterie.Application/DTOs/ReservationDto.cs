using Billetterie.Domain.Entities;

namespace Billetterie.Application.DTOs
{
    public class ReservationDto
    {
        public required Guid Id { get; set; }
        public required decimal MontantTotal { get; set; }
        public required DateTime DateExpiration { get; set; }
        public required StatutPaiement StatutPaiement { get; set; }
        public required IList<BilletDto> Billets { get; set; }

        // Événement concerné (toutes les places d'une réservation sont pour le même événement).
        public Guid EvenementId { get; set; }
        public string TitreEvenement { get; set; } = string.Empty;
        public string LieuEvenement { get; set; } = string.Empty;
        public DateTime? DateDebutEvenement { get; set; }
        public DateTime? DateFinEvenement { get; set; }
    }
}