<#import "footer.ftl" as loginFooter>
<#--
  Gabarit commun de toutes les pages de connexion Parterre.
  Deux colonnes : bloc sombre à gauche (marque + message), contenu à droite.

  Paramètre "panneau" : choisit le message du bloc sombre
    "connexion" | "inscription" | "defaut"  (clés panneau.<nom>.l1 / .l2 / .texte dans messages/)
-->
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false panneau="defaut">
<!DOCTYPE html>
<html class="${properties.kcHtmlClass!}"<#if realm.internationalizationEnabled> lang="${locale.currentLanguageTag}" dir="${(locale.rtl)?then('rtl','ltr')}"</#if>>

<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="robots" content="noindex, nofollow">

    <#if properties.meta?has_content>
        <#list properties.meta?split(' ') as meta>
            <meta name="${meta?split('==')[0]}" content="${meta?split('==')[1]}"/>
        </#list>
    </#if>
    <title>${msg("loginTitle",(realm.displayName!''))}</title>
    <link rel="icon" href="${url.resourcesPath}/img/favicon.ico" />
    <#if properties.stylesCommon?has_content>
        <#list properties.stylesCommon?split(' ') as style>
            <link href="${url.resourcesCommonPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if properties.scripts?has_content>
        <#list properties.scripts?split(' ') as script>
            <script src="${url.resourcesPath}/${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="importmap">
        {
            "imports": {
                "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js"
            }
        }
    </script>
    <#if scripts??>
        <#list scripts as script>
            <script src="${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="module">
        import { startSessionPolling } from "${url.resourcesPath}/js/authChecker.js";

        startSessionPolling(
          "${url.ssoLoginInOtherTabsUrl?no_esc}"
        );
    </script>
</head>

<body class="parterre-corps ${bodyClass}">
<div class="parterre-page">

    <#-- ===== Colonne gauche : le seul bloc sombre de l'écran ===== -->
    <aside class="parterre-panneau">
        <div class="parterre-marque">
            <img src="${url.resourcesPath}/img/logo-symbole.svg" width="40" height="40" alt="">
            <span>${(realm.displayName!'Parterre')}</span>
        </div>
        <div class="parterre-message">
            <p class="parterre-message-titre">
                <span>${msg("panneau." + panneau + ".l1")}</span>
                <span>${msg("panneau." + panneau + ".l2")}</span>
            </p>
            <p class="parterre-message-texte">${msg("panneau." + panneau + ".texte")}</p>
        </div>
    </aside>

    <#-- ===== Colonne droite : titre, message, formulaire ===== -->
    <main class="parterre-contenu">
        <div class="parterre-colonne">
            <header class="parterre-entete">
            <#if !(auth?has_content && auth.showUsername() && !auth.showResetCredentials())>
                <h1 id="kc-page-title"><#nested "header"></h1>
            <#else>
                <#nested "show-username">
                <h1 id="kc-page-title"><#nested "header"></h1>
                <div id="kc-username" class="${properties.kcFormGroupClass!}">
                    <span id="kc-attempted-username">${auth.attemptedUsername}</span>
                    <a id="reset-login" href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a>
                </div>
            </#if>
            </header>

            <div id="kc-content">
              <div id="kc-content-wrapper">

                <#-- Une action lancée par l'appli ne doit pas afficher l'avertissement "action requise" pendant la connexion -->
                <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
                    <div class="${properties.kcAlertClass!} parterre-alerte--${message.type}" role="alert">
                        <span class="${properties.kcAlertTitleClass!}">${kcSanitize(message.summary)?no_esc}</span>
                    </div>
                </#if>

                <#nested "form">

                <#if auth?has_content && auth.showTryAnotherWayLink()>
                    <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post">
                        <div class="${properties.kcFormGroupClass!}">
                            <input type="hidden" name="tryAnotherWay" value="on"/>
                            <a href="#" id="try-another-way"
                               onclick="document.forms['kc-select-try-another-way-form'].requestSubmit();return false;">${msg("doTryAnotherWay")}</a>
                        </div>
                    </form>
                </#if>

                <#nested "socialProviders">

                <#if displayInfo>
                    <div id="kc-info" class="${properties.kcSignUpClass!}">
                        <div id="kc-info-wrapper">
                            <#nested "info">
                        </div>
                    </div>
                </#if>
              </div>
            </div>

            <@loginFooter.content/>
        </div>
    </main>
</div>
</body>
</html>
</#macro>
