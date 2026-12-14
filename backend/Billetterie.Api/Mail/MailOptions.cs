namespace Billetterie.Api.Mail
{
    public class MailOptions
    {
        public const string Section = "Mail";
        public string Host { get; set; } = "";
        public int Port { get; set; }
        public string From { get; set; } = "";
    }
}
