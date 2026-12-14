namespace UGTM.Modules.Notifications.Infrastructure.Push;

public sealed class FcmOptions
{
    public const string SectionName = "Notifications:Fcm";

    public bool Enabled { get; set; }
    public string? CredentialsPath { get; set; }
    public string? CredentialsJson { get; set; }
}
