namespace Billetterie.Api.Mail
{
    public class MailSettings
    {
        public const string Section = "Mail";
        public string Host { get; set; } = "";
        public int Port { get; set; }
        public string SenderName { get; set; } = "";
        public string SenderEmail { get; set; } = "";
        public bool UseSsl { get; set; }
        public string? UserName { get; set; }
        public string? Password { get; set; }
    }
}