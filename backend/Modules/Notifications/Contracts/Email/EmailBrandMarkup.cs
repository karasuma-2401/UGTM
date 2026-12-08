namespace UGTM.Modules.Notifications.Contracts.Email;

/// <summary>
/// Attachment-free HTML brand emblem and shared CTA markup for all UGTM email templates.
/// Mirrors <c>frontend/public/favicon.svg</c> and <c>frontend/assets/logo_UGTM_mark.svg</c>
/// (2x2 square UG/TM mark in #2054A5 and #F06418) using email-client-safe tables so Gmail,
/// Outlook, and Apple Mail render it without external images, inline SVG, or CID attachments.
/// </summary>
public static class EmailBrandMarkup
{
    public const string BrandBlue = "#2054A5";
    public const string BrandMarkOrange = "#F06418";
    public const string BrandAccentOrange = "#FA7921";

    public static string RenderHeaderBrand() =>
        $$"""
        <table role="presentation" width="44" height="44" border="0" cellpadding="0" cellspacing="0" aria-label="UGTM" style="width:44px;height:44px;border-collapse:collapse;table-layout:fixed;">
          <tr bgcolor="{{BrandBlue}}" style="background-color:{{BrandBlue}};">
            <td width="22" height="22" align="center" valign="bottom" bgcolor="{{BrandBlue}}" style="width:20px;height:21px;padding:0 0 1px 2px;background-color:{{BrandBlue}};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:900;line-height:18px;text-align:center;">U</td>
            <td width="22" height="22" align="center" valign="bottom" bgcolor="{{BrandBlue}}" style="width:20px;height:21px;padding:0 2px 1px 0;background-color:{{BrandBlue}};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:900;line-height:18px;text-align:center;">G</td>
          </tr>
          <tr bgcolor="{{BrandMarkOrange}}" style="background-color:{{BrandMarkOrange}};">
            <td width="22" height="22" align="center" valign="top" bgcolor="{{BrandMarkOrange}}" style="width:20px;height:20px;padding:2px 0 0 2px;background-color:{{BrandMarkOrange}};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:900;line-height:17px;text-align:center;">T</td>
            <td width="22" height="22" align="center" valign="top" bgcolor="{{BrandMarkOrange}}" style="width:20px;height:20px;padding:2px 2px 0 0;background-color:{{BrandMarkOrange}};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:900;line-height:17px;text-align:center;">M</td>
          </tr>
        </table>
        """;

    public static string RenderCenteredPrimaryButton(string encodedUrl, string labelHtml) =>
        $$"""
        <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%;margin:0;">
          <tr>
            <td align="center" style="padding:10px 0 32px;">
              <table role="presentation" width="340" border="0" cellpadding="0" cellspacing="0" align="center" style="width:100%;max-width:340px;margin:0 auto;">
                <tr>
                  <td align="center" bgcolor="{{BrandBlue}}" style="border-radius:10px;background-color:{{BrandBlue}};background-image:linear-gradient(90deg,{{BrandBlue}} 0%,{{BrandAccentOrange}} 100%);text-align:center;">
                    <a href="{{encodedUrl}}" style="display:block;padding:15px 28px;color:#FFFFFF;font-size:16px;font-weight:700;line-height:20px;text-decoration:none;text-align:center;border-radius:10px;">{{labelHtml}}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        """;
}
