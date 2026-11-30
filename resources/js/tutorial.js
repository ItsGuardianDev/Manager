/*
 * The hands-on tutorial. Wolfje guides you through building a small administration from scratch: a customer, colleagues,
 * a project with services, hours, a purchase, invoices, leave and absence. Nothing is dimmed or blocked: he highlights
 * what to do next and notices by himself when a task is really done, by comparing what exists in the database with what
 * existed when you started.
 */
import { celebrate } from './confetti';

const KEY = 'tutorial2';
const OFFERED = 'tutorial-offered';
const data = document.getElementById('tutorial-data');

const today = new Date();
const pad = (value) => String(value).padStart(2, '0');
const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const ctx = {
    email: data?.dataset.email ?? '',
    lastMonth: iso(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
    yearStart: iso(new Date(today.getFullYear(), 0, 1)),
    today: iso(today),
};

const filled = (element) => element.value.trim().length > 0;
const hasValue = (value) => (element) => element.value === value;
const checked = (element) => element.checked;
const activeTab = (element) => element.classList.contains('text-brand-700');
const inForm = (form, selector) => `${form} ${selector}`;
const button = (scope, text) => () => {
    const matches = (element) => element.textContent.trim().toLowerCase().startsWith(text.toLowerCase());

    /* Real buttons first: a navigation link with the same words (like the "Goedkeuren" tab of the hours pages) is never the one we mean. */
    return [...document.querySelectorAll(`${scope} button`)].find(matches) ?? [...document.querySelectorAll(`${scope} a`)].find(matches);
};
const newWeekRow = () => [...document.querySelectorAll('tr[data-service-scope]')].pop() ?? null;
const weekField = (selector) => () => newWeekRow()?.querySelector(selector) ?? null;
const nameField = () => [...document.querySelectorAll('main input[name="name"]')].pop();
const submitButton = () => [...document.querySelectorAll('main button[type="submit"], main form button:not([type]), main button[form]')].filter((element) => element.getClientRects().length > 0 && !/annuleren|terug|verwijder|importeren/i.test(element.textContent)).pop();
const save = () => ({ target: submitButton, text: (element) => `Klik op "${element.textContent.trim()}" om het op te slaan.` });

const FIRST_ORG = { from: '/organizations', selector: 'main table a[href*="/organizations/"]' };
const FIRST_EMPLOYEE = { from: '/employees', selector: 'main table a[href*="/employees/"]' };
const FIRST_PROJECT = { from: '/projects', selector: 'main table a[href*="/projects/"]' };
const FIRST_DRAFT = { from: '/invoicing?tab=drafts', selector: 'main table a[href*="/invoicing/invoices/"]' };
const FIRST_SENT = { from: '/invoicing?tab=outstanding', selector: 'main table a[href*="/invoicing/invoices/"]' };
const FIRST_INVOICE = { from: '/invoicing?tab=all', selector: 'main table a[href*="/invoicing/invoices/"]' };

const organizationHints = (typeValue, typeName, namePlaceholder) => [
    { when: /^\/organizations$/, target: { tag: 'a', text: '+ Nieuw' }, text: 'Klik rechtsboven op "+ Nieuw".' },
    { when: /^\/organizations\/create/, target: 'select[name="type"]', until: hasValue(typeValue), text: `Kies bij Relatiesoort "${typeName}".` },
    { when: /^\/organizations\/create/, target: 'input[name="name"]', until: (element) => element.value.trim().length > 2, text: `Typ bij Naam bedrijf een naam, bijvoorbeeld "${namePlaceholder}".` },
    { when: /^\/organizations\/create/, target: 'input[name="email"]', until: (element) => element.value.includes('@'), optional: true, text: 'Vul een e-mailadres in. Hier stuur je later de facturen naartoe.' },
    { when: /^\/organizations\/create/, target: 'select[name="payment_term_days"]', until: (element) => element.value !== '30', optional: true, text: 'De betaaltermijn bepaalt de vervaldatum van facturen. Zet hem op 14 dagen.' },
    { when: /^\/organizations\/create/, ...save() },
];

const TASKS = [
    {
        chapter: 'Relaties', key: 'org_customer', title: 'Maak je eerste klant', go: '/organizations',
        goal: 'Een klant is een bedrijf waaraan je gaat factureren.',
        hints: organizationHints('customer', 'Klant', 'Bakkerij De Gouden Korst'),
    },
    {
        chapter: 'Relaties', key: 'person_contact', title: 'Voeg een contactpersoon toe', go: { follow: FIRST_ORG }, needs: 'Maak eerst een klant.',
        goal: 'Een contactpersoon is een mens bij de klant, die je later de factuur stuurt.',
        hints: [
            { when: /^\/organizations\/\d+$/, target: 'button[data-tab-target="people"]', until: activeTab, text: 'Open het tabblad "Contactpersonen bij dit bedrijf".' },
            { when: /^\/organizations\/\d+$/, target: { tag: 'a', text: 'Nieuwe persoon' }, text: 'Klik op "Nieuwe persoon".' },
            { when: /^\/people\/create/, target: 'input[name="first_name"]', until: filled, text: 'Typ een voornaam, bijvoorbeeld Piet.' },
            { when: /^\/people\/create/, target: 'input[name="last_name"]', until: filled, text: 'De achternaam is verplicht, bijvoorbeeld Bakker.' },
            { when: /^\/people\/create/, target: 'input[name="email"]', until: (element) => element.value.includes('@'), optional: true, text: 'Vul zijn e-mailadres in. Dat gebruik je straks voor de factuur.' },
            { when: /^\/people\/create/, ...save() },
        ],
    },
    {
        chapter: 'Relaties', key: 'invoice_contact', title: 'Kies wie de factuur krijgt', go: { follow: FIRST_ORG, suffix: '/edit' }, needs: 'Maak eerst een klant met een contactpersoon.',
        goal: 'Bij het bedrijf kies je de contactpersoon voor facturen. Daar gaat de factuur per e-mail heen.',
        hints: [
            { when: /^\/organizations\/\d+$/, target: { tag: 'a', text: 'Bedrijfsgegevens bewerken' }, text: 'Klik op "Bedrijfsgegevens bewerken".' },
            { when: /^\/organizations\/\d+\/edit/, target: 'select[name="invoice_contact_person_id"]', until: (element) => element.value !== '', text: 'Scrol naar Facturatievoorkeuren en kies bij Contactpersoon je contactpersoon.' },
            { when: /^\/organizations\/\d+\/edit/, ...save() },
        ],
    },
    {
        chapter: 'Relaties', key: 'org_supplier', title: 'Maak een leverancier', go: '/organizations',
        goal: 'Een leverancier is een bedrijf van wie jij iets koopt. Je hebt hem straks nodig voor de inkoop.',
        hints: organizationHints('supplier', 'Leverancier', 'Houthandel Van Dijk'),
    },
    {
        chapter: 'Medewerkers', key: 'team', title: 'Maak een team', go: '/teams',
        goal: 'Teams groeperen medewerkers. Elk team kan een teammanager hebben.',
        hints: [
            { when: /^\/teams/, target: nameField, until: filled, text: 'Typ onder Nieuw team een naam, bijvoorbeeld Ontwerp.' },
            { when: /^\/teams/, target: button('main', 'Team aanmaken'), text: 'Klik op "Team aanmaken".' },
        ],
    },
    {
        chapter: 'Medewerkers', key: 'self_employee', title: 'Maak jezelf medewerker', go: '/employees/create', kind: 'state',
        goal: 'Zonder medewerkerprofiel kun je geen uren schrijven. Je koppelt het profiel aan je eigen inlogaccount.',
        hints: [
            { when: /^\/employees$/, target: { tag: 'a', text: '+ Nieuwe medewerker' }, text: 'Klik op "+ Nieuwe medewerker".' },
            { when: /^\/employees\/create/, target: 'input[name="first_name"]', until: filled, text: 'Typ je eigen voornaam.' },
            { when: /^\/employees\/create/, target: 'input[name="last_name"]', until: filled, text: 'En je achternaam.' },
            { when: /^\/employees\/create/, target: 'input[name="email"]', until: (element) => element.value.trim().toLowerCase() === ctx.email.toLowerCase(), text: () => `Typ bij E-mail werk precies ${ctx.email}. Zo koppelt het systeem dit profiel aan je account.` },
            { when: /^\/employees\/create/, target: 'input[name="invite"]', until: checked, text: 'Vink "Uitnodiging per e-mail versturen" aan. Je wachtwoord blijft hetzelfde en je blijft ingelogd.' },
            { when: /^\/employees\/create/, target: 'select[name="user_group_id"]', until: (element) => element.value !== '', text: 'Kies bij Gebruikersgroep "Beheerder".' },
            { when: /^\/employees\/create/, ...save() },
        ],
    },
    {
        chapter: 'Medewerkers', key: 'colleague', title: 'Voeg een collega toe', go: '/employees/create',
        goal: 'Een tweede medewerker, bijvoorbeeld Sanne. Je gaat voor haar verlof regelen, want je kunt je eigen verlof niet goedkeuren.',
        hints: [
            { when: /^\/employees$/, target: { tag: 'a', text: '+ Nieuwe medewerker' }, text: 'Klik op "+ Nieuwe medewerker".' },
            { when: /^\/employees\/create/, target: 'input[name="first_name"]', until: filled, text: 'Typ de voornaam van je collega, bijvoorbeeld Sanne.' },
            { when: /^\/employees\/create/, target: 'input[name="last_name"]', until: filled, text: 'En de achternaam.' },
            { when: /^\/employees\/create/, target: 'input[name="email"]', until: (element) => element.value.includes('@') && element.value.trim().toLowerCase() !== ctx.email.toLowerCase(), text: 'Geef haar een ander e-mailadres dan het jouwe, bijvoorbeeld sanne@example.com.' },
            { when: /^\/employees\/create/, target: 'input[name="hired_at"]', until: filled, optional: true, text: 'Vul bij Datum in dienst de eerste januari van dit jaar in.' },
            { when: /^\/employees\/create/, ...save() },
        ],
    },
    {
        chapter: 'Medewerkers', key: 'contract', title: 'Geef een medewerker een contract', go: { follow: FIRST_EMPLOYEE }, needs: 'Maak eerst een medewerker.',
        goal: 'Het contract bepaalt de contractvorm en het aantal uren per week.',
        hints: [
            { when: /^\/employees\/\d+$/, target: 'button[data-tab-target="contracts"]', until: activeTab, text: 'Open het tabblad Contracten.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/contracts"]', 'input[name="start_date"]'), until: filled, text: 'Vul onder Nieuw contract de Startdatum in, bijvoorbeeld de eerste januari.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/contracts"]', 'input[name="hours_per_week"]'), until: filled, text: 'Vul het aantal Uren per week in, bijvoorbeeld 40.' },
            { when: /^\/employees\/\d+$/, target: button('form[action$="/contracts"]', 'Contract toevoegen'), text: 'Klik op "Contract toevoegen".' },
        ],
    },
    {
        chapter: 'Medewerkers', key: 'schedule', title: 'Maak een rooster', go: { follow: FIRST_EMPLOYEE }, needs: 'Maak eerst een medewerker.',
        goal: 'Het rooster zegt op welke dagen iemand werkt. Daarmee rekent het systeem verlofuren uit.',
        hints: [
            { when: /^\/employees\/\d+$/, target: 'button[data-tab-target="schedule"]', until: activeTab, text: 'Open het tabblad Rooster.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/schedules"]', 'input[name="effective_from"]'), until: filled, text: () => `Vul de Begindatum in, bijvoorbeeld ${ctx.yearStart}.` },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/schedules"]', 'input[name="cost_rate"]'), until: filled, text: 'Vul de Kostprijs per uur in: wat een uur van deze medewerker jou kost, bijvoorbeeld 60.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/schedules"]', 'input[name="sales_rate"]'), until: filled, text: 'Vul het Verkooptarief in: wat je gemiddeld voor een uur rekent, bijvoorbeeld 110. De werkdagen staan al ingevuld.' },
            { when: /^\/employees\/\d+$/, target: button('form[action$="/schedules"]', 'Rooster opslaan'), text: 'Klik op "Rooster opslaan".' },
        ],
    },
    {
        chapter: 'Medewerkers', key: 'leave_balance', title: 'Geef verlofuren', go: { follow: FIRST_EMPLOYEE }, needs: 'Maak eerst een medewerker.',
        goal: 'Zonder verlofsaldo kan niemand verlof opnemen. Je kent hier uren toe.',
        hints: [
            { when: /^\/employees\/\d+$/, target: 'button[data-tab-target="leave"]', until: activeTab, text: 'Open het tabblad Verlof.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/balance"]', 'select[name="action"]'), until: hasValue('allocation'), text: 'Kies bij Actie "Verlofuren toekennen (vakantie)".' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/balance"]', 'input[name="hours"]'), until: filled, text: 'Vul bij Uren in hoeveel verlofuren je toekent, bijvoorbeeld 200.' },
            { when: /^\/employees\/\d+$/, target: button('form[action$="/balance"]', 'Opslaan'), text: 'Klik op Opslaan.' },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'project', title: 'Start een project', go: '/projects', needs: 'Maak eerst een klant.',
        goal: 'Een project is een opdracht voor een klant.',
        hints: [
            { when: /^\/projects$/, target: button('main', '+ Nieuw'), until: () => document.getElementById('new-project')?.open, text: 'Klik op "+ Nieuw".' },
            { when: /^\/projects$/, target: '#new-project select[name="organization_id"]', until: (element) => element.value !== '', text: 'Kies bij Bedrijf je klant.' },
            { when: /^\/projects$/, target: '#new-project input[name="name"]', until: filled, text: 'Typ een projectnaam, bijvoorbeeld "Nieuwe website".' },
            { when: /^\/projects$/, target: button('#new-project', 'Toevoegen'), text: 'Klik op Toevoegen.' },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'service_hours', title: 'Voeg een dienst met uren toe', go: { follow: FIRST_PROJECT, suffix: '/services/create' }, needs: 'Maak eerst een project.',
        goal: 'Een dienst is wat je verkoopt. Bij nacalculatie factureer je de uren die echt gemaakt zijn.',
        hints: [
            { when: /^\/projects\/\d+$/, target: { tag: 'a', text: 'Voeg dienst toe' }, text: 'Klik op "Voeg dienst toe".' },
            { when: /\/services\/create/, target: 'input[name="name"]', until: filled, text: 'Typ een omschrijving, bijvoorbeeld "Ontwerp".' },
            { when: /\/services\/create/, target: 'select[name="invoice_method"]', until: hasValue('after_calculation'), text: 'Kies als Factuurmethode "Nacalculatie".' },
            { when: /\/services\/create/, target: button('main', '+ Voeg urensoort toe'), until: () => document.querySelector('select[name^="hour_lines"]'), text: 'Klik onder Urenregistratie op "+ Voeg urensoort toe".' },
            { when: /\/services\/create/, target: 'select[name^="hour_lines"][name$="[hour_type_id]"]', until: (element) => element.value !== '', text: 'Kies een urensoort, bijvoorbeeld Architect.' },
            { when: /\/services\/create/, target: 'input[name^="hour_lines"][name$="[hours]"]', until: filled, text: 'Vul het budget aan uren in, bijvoorbeeld 10, en eventueel een uurtarief.' },
            { when: /\/services\/create/, target: 'input[name="allow_hours"]', until: checked, text: 'Laat "Uren mogen worden geboekt" aangevinkt, anders kan niemand uren op deze dienst schrijven.' },
            { when: /\/services\/create/, ...save() },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'service_fixed', title: 'Voeg een dienst met vaste prijs toe', go: { follow: FIRST_PROJECT, suffix: '/services/create' }, needs: 'Maak eerst een project.',
        goal: 'Bij een vaste prijs spreek je vooraf een bedrag af en factureer je het één keer.',
        hints: [
            { when: /^\/projects\/\d+$/, target: { tag: 'a', text: 'Voeg dienst toe' }, text: 'Klik op "Voeg dienst toe".' },
            { when: /\/services\/create/, target: 'input[name="name"]', until: filled, text: 'Typ een omschrijving, bijvoorbeeld "Logo".' },
            { when: /\/services\/create/, target: 'select[name="invoice_method"]', until: hasValue('fixed_price'), text: 'Kies als Factuurmethode "Vaste prijs".' },
            { when: /\/services\/create/, target: 'input[name="price"]', until: (element) => Number(element.value) > 0, text: 'Vul de prijs in, bijvoorbeeld 750 (excl. btw).' },
            { when: /\/services\/create/, ...save() },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'service_subscription', title: 'Voeg een abonnement toe', go: { follow: FIRST_PROJECT, suffix: '/services/create' }, needs: 'Maak eerst een project.',
        goal: 'Een abonnement factureer je telkens opnieuw, bijvoorbeeld elke maand. Je laat het systeem dat zelf doen.',
        hints: [
            { when: /^\/projects\/\d+$/, target: { tag: 'a', text: 'Voeg dienst toe' }, text: 'Klik op "Voeg dienst toe".' },
            { when: /\/services\/create/, target: 'input[name="name"]', until: filled, text: 'Typ een omschrijving, bijvoorbeeld "Hosting".' },
            { when: /\/services\/create/, target: 'select[name="invoice_method"]', until: hasValue('subscription'), text: 'Kies als Factuurmethode "Abonnement".' },
            { when: /\/services\/create/, target: 'input[name="price"]', until: (element) => Number(element.value) > 0, text: 'Vul de prijs per periode in, bijvoorbeeld 25.' },
            { when: /\/services\/create/, target: 'select[name="auto_invoice"]', until: (element) => element.value !== 'off', text: 'Kies bij Facturatie "Automatisch conceptfactuur aanmaken". Dan maakt het systeem de facturen zelf.' },
            { when: /\/services\/create/, target: 'input[name="invoice_from"]', until: (element) => element.value !== '' && element.value < ctx.today, text: () => `Vul bij Factureren vanaf een datum in het verleden in, bijvoorbeeld ${ctx.lastMonth} (de eerste dag van vorige maand). Dan staat er straks een periode klaar om te factureren.` },
            { when: /\/services\/create/, ...save() },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'hours_written', title: 'Schrijf je eerste uren', go: '/hours/week', needs: 'Maak eerst een project met een dienst waarop uren mogen worden geboekt, en je eigen medewerkerprofiel.',
        goal: 'In de weekstaat typ je per dag hoeveel uur je aan welke dienst werkte.',
        hints: [
            { when: /^\/hours\/week/, target: '[data-week-add]', until: () => newWeekRow(), text: 'Klik op "+ Rij toevoegen" onderaan de tabel.' },
            { when: /^\/hours\/week/, target: weekField('select[data-project-select]'), until: (element) => element.value !== '', text: 'Kies in de nieuwe rij je project.' },
            { when: /^\/hours\/week/, target: weekField('select[data-service-select]'), until: (element) => element.value !== '', text: 'Kies de dienst waarop je uren schrijft, bijvoorbeeld die met nacalculatie.' },
            { when: /^\/hours\/week/, target: weekField('select[name$="[hour_type_id]"]'), until: (element) => element.value !== '', text: 'Kies de urensoort, bijvoorbeeld Architect.' },
            { when: /^\/hours\/week/, target: () => weekField(`input[data-cell="${ctx.today}"]`)() ?? weekField('input[data-cell]')(), until: (element) => element.value !== '', text: 'Typ in het vakje van vandaag het aantal uren, bijvoorbeeld 6.' },
            { when: /^\/hours\/week/, target: button('main form#week-form', 'Opslaan'), text: 'Klik op Opslaan.' },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'hours_submitted', title: 'Dien je uren in', go: '/hours/week', needs: 'Schrijf eerst uren.',
        goal: 'Je dient de week in zodat iemand de uren kan goedkeuren.',
        hints: [
            { when: /^\/hours\/week/, target: button('main', 'Week indienen'), text: 'Klik op "Week indienen ter goedkeuring".' },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'hours_approved', title: 'Keur de uren goed', go: '/hours/approvals', needs: 'Dien eerst uren in.',
        goal: 'Pas goedgekeurde uren komen op een factuur. Als beheerder mag je alles goedkeuren.',
        hints: [
            { when: /^\/hours\/approvals/, target: 'main input[data-row-check]', until: () => document.querySelectorAll('main input[data-row-check]:checked').length > 0, text: 'Vink de ingediende urenregel aan.' },
            { when: /^\/hours\/approvals/, target: 'main button[name="action"][value="approve"]', text: 'Klik bij "Met selectie" op de groene knop Goedkeuren.' },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'purchase', title: 'Boek een inkoop', go: '/purchases/create', needs: 'Maak eerst een project met een dienst en een leverancier.',
        goal: 'Een inkoop is een rekening van een leverancier die bij een project hoort.',
        hints: [
            { when: /^\/purchases\/create/, target: 'select[name="project_id"]', until: (element) => element.value !== '', text: 'Kies het project.' },
            { when: /^\/purchases\/create/, target: 'select[name="supplier_id"]', until: (element) => element.value !== '', text: 'Kies bij Crediteur je leverancier.' },
            { when: /^\/purchases\/create/, target: 'input[name="description"]', until: filled, text: 'Typ een omschrijving, bijvoorbeeld "Houten maquette".' },
            { when: /^\/purchases\/create/, target: 'select[name="lines[0][project_service_id]"]', until: (element) => element.value !== '', text: 'Kies onder Regels de dienst waarop de kosten geboekt worden.' },
            { when: /^\/purchases\/create/, target: 'input[name="lines[0][unit_price]"]', until: filled, text: 'Vul de Prijs in, bijvoorbeeld 120.' },
            { when: /^\/purchases\/create/, ...save() },
        ],
    },
    {
        chapter: 'Projecten en uren', key: 'purchase_processed', title: 'Verwerk de inkoop', go: '/purchases', needs: 'Boek eerst een inkoop.',
        goal: 'Met Verwerken zeg je dat je de boeking gecontroleerd hebt.',
        hints: [{ when: /^\/purchases$/, target: button('main', 'Verwerken'), text: 'Klik bij je boeking op Verwerken.' }],
    },
    {
        chapter: 'Facturen', key: 'invoice_draft', title: 'Maak je eerste factuur', go: '/invoicing', needs: 'Je hebt goedgekeurde uren of een dienst met vaste prijs nodig.',
        goal: 'Onder Te factureren staat wat klaarstaat. Je maakt er een conceptfactuur van.',
        hints: [
            { when: /^\/invoicing$/, target: 'main table a[href*="/invoicing/projects/"]', text: 'Klik op het project in de lijst.' },
            { when: /^\/invoicing\/projects\/\d+/, target: 'main input[type="checkbox"]', until: () => document.querySelectorAll('main input[type="checkbox"]:checked').length > 0, text: 'Vink de regels aan die je wilt factureren.' },
            { when: /^\/invoicing\/projects\/\d+/, target: button('main', 'Maak factuur'), text: 'Klik op "Maak factuur".' },
        ],
    },
    {
        chapter: 'Facturen', key: 'invoice_sent', title: 'Verstuur de factuur', go: { follow: FIRST_DRAFT }, needs: 'Maak eerst een conceptfactuur.',
        goal: 'Bij het versturen krijgt de factuur zijn nummer en wordt hij vergrendeld.',
        hints: [
            { when: /^\/invoicing\/invoices\/\d+/, target: 'input[name="method"][value="email"]', until: checked, text: 'Kies "Verzenden per e-mail". Heeft het bedrijf geen e-mailadres, kies dan "PDF afdrukken".' },
            { when: /^\/invoicing\/invoices\/\d+/, target: button('main', 'Verstuur factuur'), text: 'Klik op "Verstuur factuur".' },
        ],
    },
    {
        chapter: 'Facturen', key: 'payment', title: 'Registreer een betaling', go: { follow: FIRST_SENT }, needs: 'Verstuur eerst een factuur.',
        goal: 'De klant betaalt vaak in delen. Je noteert elke betaling.',
        hints: [
            { when: /^\/invoicing\/invoices\/\d+/, target: 'input[name="amount"]', until: filled, text: 'Vul bij Bedrag een deel van het totaal in, een eerste termijn.' },
            { when: /^\/invoicing\/invoices\/\d+/, target: button('main', 'Verwerk betaling'), text: 'Klik op "Verwerk betaling".' },
        ],
    },
    {
        chapter: 'Facturen', key: 'invoice_paid', title: 'Rond de betaling af', go: { follow: FIRST_SENT }, needs: 'Registreer eerst een deelbetaling.',
        goal: 'Registreer het restant. Dan wordt de factuur Betaald.',
        hints: [
            { when: /^\/invoicing\/invoices\/\d+/, target: 'input[name="amount"]', until: filled, text: 'Vul het bedrag in dat nog Openstaand is.' },
            { when: /^\/invoicing\/invoices\/\d+/, target: button('main', 'Verwerk betaling'), text: 'Klik op "Verwerk betaling". Is alles betaald, dan krijg je confetti.' },
        ],
    },
    {
        chapter: 'Facturen', key: 'subscription_run', title: 'Laat een abonnement zichzelf factureren', go: '/invoicing', needs: 'Maak eerst een abonnement met Factureren vanaf in het verleden.',
        goal: 'Elke ochtend doet het systeem dit vanzelf. Nu doe je het met de hand.',
        hints: [{ when: /^\/invoicing$/, target: button('main', 'Abonnementen nu verwerken'), text: 'Klik op "Abonnementen nu verwerken". Daarna staat er een conceptfactuur voor je abonnement.' }],
    },
    {
        chapter: 'Facturen', key: 'credit', title: 'Maak een creditfactuur', go: { follow: FIRST_INVOICE }, needs: 'Verstuur eerst een factuur.',
        goal: 'Een verstuurde factuur wijzig je nooit. Maak je een fout, dan crediteer je hem en maak je een nieuwe.',
        hints: [
            { when: /^\/invoicing\/invoices\/\d+/, target: button('main', 'Creditfactuur maken'), text: 'Klik op "Creditfactuur maken" en bevestig. Er ontstaat een nieuw concept met negatieve bedragen.' },
            { when: /^\/invoicing\/invoices\/\d+/, text: 'Dit is een concept. Ga terug naar Facturen en open een verstuurde factuur: alleen die kun je crediteren.' },
        ],
    },
    {
        chapter: 'Verlof en verzuim', key: 'leave_request', title: 'Vraag verlof aan voor je collega', go: '/employees', needs: 'Maak eerst een collega met een rooster en verlofuren.',
        goal: 'Open je collega, niet jezelf: je kunt je eigen verlof straks niet goedkeuren.',
        hints: [
            { when: /^\/employees$/, target: 'main table', text: 'Klik op de naam van je collega.' },
            { when: /^\/employees\/\d+$/, target: 'button[data-tab-target="leave"]', until: activeTab, text: 'Open het tabblad Verlof.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/leave"]', 'input[name="start_date"]'), until: filled, text: 'Kies onder Verlof aanvragen de datum Van, bijvoorbeeld volgende maandag.' },
            { when: /^\/employees\/\d+$/, target: inForm('form[action$="/leave"]', 'input[name="end_date"]'), until: filled, text: 'En Tot en met, dezelfde dag voor één dag verlof. Laat Uren leeg: het systeem rekent het uit het rooster.' },
            { when: /^\/employees\/\d+$/, target: button('form[action$="/leave"]', 'Aanvragen'), text: 'Klik op Aanvragen.' },
        ],
    },
    {
        chapter: 'Verlof en verzuim', key: 'leave_approved', title: 'Keur het verlof goed', go: '/leave-requests', needs: 'Vraag eerst verlof aan voor je collega.',
        goal: 'Leidinggevenden handelen verlof af. Bij goedkeuren gaan de uren van het saldo af.',
        hints: [{ when: /^\/leave-requests/, target: 'main button[name="decision"][value="approve"]', text: 'Klik bij de aanvraag van je collega op Goedkeuren.' }],
    },
    {
        chapter: 'Verlof en verzuim', key: 'absence', title: 'Meld iemand ziek', go: '/absences', needs: 'Maak eerst een medewerker.',
        goal: 'Zo houdt het systeem verzuim bij en rekent het het verzuimpercentage uit.',
        hints: [
            { when: /^\/absences/, target: 'main select[name="employee_id"]', until: (element) => element.value !== '', text: 'Kies onder Ziek melden je collega.' },
            { when: /^\/absences/, target: 'main input[name="start_date"]', until: filled, text: 'Vul de Eerste ziektedag in.' },
            { when: /^\/absences/, target: 'main input[name="percentage"]', until: filled, optional: true, text: 'Vul de Arbeidsongeschiktheid in procenten in, bijvoorbeeld 100.' },
            { when: /^\/absences/, target: button('main', 'Registreren'), text: 'Klik op Registreren.' },
        ],
    },
];

const readState = () => {
    try {
        return JSON.parse(localStorage.getItem(KEY));
    } catch {
        return null;
    }
};

const state = { baseline: {}, done: [], skipped: [], collapsed: false, available: [], counts: {}, active: false, starting: false, celebrating: false, listing: false, target: null };
const writeState = () => localStorage.setItem(KEY, JSON.stringify({ active: state.active, baseline: state.baseline, done: state.done, skipped: state.skipped, collapsed: state.collapsed, available: state.available, counts: state.counts }));

let card = null;
let ring = null;
let blockers = [];
let body = null;
let loop = 0;
let polling = 0;
let frame = 0;
let drawToken = 0;
let shownKey = null;
let animateUntil = 0;
let polling_busy = false;
let observers = [];
const scrolledFor = new WeakSet();
let typedAt = 0;
let lastPercent = null;
let instantStart = false;
let ringArmed = false;

const visible = (element) => element && element.isConnected && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';

const findTarget = (spec) => {
    if (!spec) {
        return null;
    }

    if (typeof spec === 'function') {
        const found = spec();

        return visible(found) ? found : null;
    }

    if (typeof spec === 'string') {
        return [...document.querySelectorAll(spec)].find(visible) ?? null;
    }

    const needle = spec.text.toLowerCase();

    return [...document.querySelectorAll(spec.tag ?? '*')].find((element) => visible(element) && element.textContent.trim().toLowerCase().startsWith(needle)) ?? null;
};

const tasks = () => TASKS.filter((task) => state.available.includes(task.key));
const isDone = (task) => state.done.includes(task.key);
const currentTask = () => tasks().find((task) => !isDone(task) && !state.skipped.includes(task.key));

const taskDone = (task) => {
    const count = state.counts[task.key] ?? 0;

    return task.kind === 'state' ? count > 0 : count > (state.baseline[task.key] ?? 0);
};

const path = () => location.pathname + location.search;

const destination = async (go) => {
    if (typeof go === 'string') {
        return go;
    }

    try {
        const response = await fetch(go.follow.from, { credentials: 'same-origin', headers: { Accept: 'text/html' } });
        const href = new DOMParser().parseFromString(await response.text(), 'text/html').querySelector(go.follow.selector)?.getAttribute('href');

        return href ? new URL(href, location.origin).pathname + (go.suffix ?? '') : null;
    } catch {
        return null;
    }
};

/* The first hint for this page that still has something left to do. */
const activeHint = (task) => {
    for (const hint of task.hints) {
        if (!hint.when.test(path())) {
            continue;
        }

        let target = null;

        try {
            target = findTarget(hint.target);

            if (hint.target && !target) {
                continue;
            }

            /* While someone is still typing in a field, the highlight stays: it moves on after a short pause or when the field loses focus. */
            const typing = target instanceof HTMLInputElement && !['checkbox', 'radio'].includes(target.type) && document.activeElement === target && Date.now() - typedAt < 1100;

            if (hint.until && target && hint.until(target) && !typing) {
                continue;
            }
        } catch {
            continue;
        }

        return { hint, target };
    }

    return null;
};

const el = (html) => {
    const template = document.createElement('template');

    template.innerHTML = html.trim();

    return template.content.firstElementChild;
};

const escape = (text) => String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

/* Everything of the tutorial lives in the top layer, so it stays visible above open dialogs. */
const layer = (element) => {
    element.classList.add('tut-layer');
    element.setAttribute('popover', 'manual');

    return element;
};

const promote = () => {
    [...blockers, ring, card].forEach((element) => {
        if (!element?.showPopover) {
            return;
        }

        try {
            if (element.matches(':popover-open')) {
                element.hidePopover();
            }

            element.showPopover();
        } catch {
            /* without popover support the layers keep their normal z-index */
        }
    });
    window.wolfControl?.promote();
};

const scroller = (target) => {
    for (let node = target?.parentElement; node; node = node.parentElement) {
        const overflow = getComputedStyle(node).overflowY;

        if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight) {
            return node;
        }
    }

    return document.scrollingElement;
};

const BASE = 'w-[19.5rem] max-w-[calc(100vw-1rem)] rounded-2xl bg-white text-ink shadow-2xl ring-1 ring-slate-200';

const mount = (instant) => {
    instantStart = instant;
    ringArmed = false;
    card = layer(el(`<div class="fixed left-0 top-0 z-[55]" data-tutorial-card style="transition:none"><div class="${BASE} p-4" data-body></div></div>`));
    body = card.firstElementChild;
    body.innerHTML = '<div data-inner></div>';
    body.style.transition = 'padding .35s ease';
    ring = layer(el('<div class="tut-ring pointer-events-none fixed z-[54] rounded-xl opacity-0 ring-2 ring-white/90" data-tutorial-ring style="--glow:4px"></div>'));
    blockers = [0, 1, 2, 3].map(() => layer(el('<div class="fixed z-[53]" style="display:none;left:0;top:0;cursor:not-allowed" data-tutorial-blocker></div>')));
    document.body.append(...blockers, ring, card);

    if (!instant) {
        card.style.opacity = '0';
    }

    promote();

    blockers.forEach((blocker) => {
        blocker.addEventListener('wheel', (event) => {
            event.preventDefault();
            scroller(state.target).scrollBy({ top: event.deltaY, left: event.deltaX });
        }, { passive: false });
        blocker.addEventListener('pointerdown', () => {
            body?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 260 });
            window.dispatchEvent(new Event('wolf:nudge'));
        });
    });

    const resize = new ResizeObserver(() => layoutDock());

    resize.observe(body);
    observers.push(() => resize.disconnect());

    /* A dialog that opens later would land above the tutorial: lift the tutorial again. */
    const watcher = new MutationObserver((records) => {
        if (records.some((record) => record.target.matches?.('dialog[open]') && !record.target.dataset.system)) {
            setTimeout(promote, 0);
        }
    });

    watcher.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    observers.push(() => watcher.disconnect());
};

/*
 * Where the card and the wolf stand. They prefer the bottom right corner, but move to another corner as soon as they would
 * cover the highlighted element, so the thing you have to click is never hidden behind them.
 */
let dockPosition = 'BR';
let dockKey = '';
let dockReady = false;

const layoutDock = () => {
    if (!card || !body) {
        return;
    }

    const width = body.offsetWidth;
    const height = body.offsetHeight;

    if (height === 0) {
        return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const size = window.wolfControl?.size ?? { width: 132, height: 83 };
    const narrow = vw < 720;
    const edge = vw >= 1024 ? 224 : 0;
    const wolfSide = narrow ? 0 : size.width - 22;
    const rect = state.target?.getBoundingClientRect();
    const key = [dockPosition, width, height, vw, vh, rect ? [rect.left, rect.top, rect.width, rect.height].map(Math.round).join(',') : ''].join('|');

    if (key === dockKey) {
        return;
    }

    dockKey = key;

    const spots = {
        BR: [vw - 16 - width, vh - 16 - height],
        BL: [edge + 16 + wolfSide, vh - 16 - height],
        TR: [vw - 16 - width, 16 + (narrow ? size.height : 0)],
        TL: [edge + 16 + wolfSide, 16 + (narrow ? size.height : 0)],
    };

    const covers = ([x, y]) => {
        if (!rect) {
            return false;
        }

        const pad = 16;
        const left = x - wolfSide;
        const top = narrow ? y - size.height + 12 : Math.min(y, y + height - size.height + 6);

        return !(rect.right + pad < left || rect.left - pad > x + width || rect.bottom + pad < top || rect.top - pad > y + height);
    };

    dockPosition = [dockPosition, 'BR', 'BL', 'TR', 'TL'].find((name) => !covers(spots[name])) ?? dockPosition;

    const [x, y] = spots[dockPosition];

    card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    window.wolfControl?.guide(Math.max(4, narrow ? vw - size.width - 8 : x - size.width + 22), Math.max(4, narrow ? y - size.height + 12 : y + height - size.height + 6), 1, !dockReady);

    if (!dockReady) {
        dockReady = true;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (card) {
                card.style.transition = 'transform .55s cubic-bezier(.2,.8,.2,1), opacity .5s ease';
                card.style.opacity = '1';
            }
        }));
    }
};

const progressBar = () => {
    const list = tasks();
    const done = list.filter(isDone).length;

    return { done, total: list.length, percent: list.length ? (done / list.length) * 100 : 0 };
};

const checklist = () => {
    const chapters = [...new Set(tasks().map((task) => task.chapter))];

    return chapters.map((chapter) => `
        <p class="mt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 first:mt-0">${chapter}</p>
        ${tasks().filter((task) => task.chapter === chapter).map((task) => `
            <div class="flex items-center gap-2 py-0.5 text-sm ${isDone(task) ? 'text-slate-400' : state.skipped.includes(task.key) ? 'text-slate-400 line-through' : 'text-ink'}">
                <span class="grid size-4 shrink-0 place-items-center rounded-full ${isDone(task) ? 'bg-emerald-500 text-white' : 'ring-1 ring-inset ring-slate-300'}">${isDone(task) ? '<svg viewBox="0 0 24 24" class="size-3" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' : ''}</span>
                <span class="truncate">${escape(task.title)}</span>
            </div>`).join('')}`).join('');
};

const header = (progress, label) => `
    <div class="mb-2 flex items-center justify-between gap-2">
        <span class="truncate text-[11px] font-semibold uppercase tracking-wider text-brand-700">${escape(label)}</span>
        <span class="flex shrink-0 items-center gap-1">
            <button type="button" data-list class="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Checklist"><svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button>
            <button type="button" data-collapse class="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Kleiner maken"><svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12"/></svg></button>
            <button type="button" data-stop class="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Tutorial stoppen"><svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </span>
    </div>
    <div class="mb-3 h-1 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-brand-500 transition-[width] duration-700 ease-out" data-progress="${progress.percent}" style="width:${progress.percent}%"></div></div>`;

/* The progress bar grows from where it was instead of jumping. */
const settleProgress = (container) => {
    const bar = container.querySelector('[data-progress]');

    if (!bar) {
        return;
    }

    const to = Number(bar.dataset.progress);

    if (lastPercent !== null && lastPercent !== to) {
        bar.style.width = `${lastPercent}%`;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            bar.style.width = `${to}%`;
        }));
    }

    lastPercent = to;
};

/*
 * Swaps the card content: the old text fades out, the card grows or shrinks to the size of the new text and the new text
 * slides in. A newer view always wins over an older one that is still waiting.
 */
const draw = (view) => {
    if (!body || view.key === shownKey) {
        return;
    }

    const inner = body.firstElementChild;
    const first = shownKey === null;
    const token = ++drawToken;
    const padding = view.compact ? 'px-4 py-3' : 'p-4';

    shownKey = view.key;

    const talk = () => {
        if (view.talk) {
            window.wolfControl?.mode('talk');
            setTimeout(() => token === drawToken && window.wolfControl?.mode('idle'), view.talk);
        }
    };

    if (first) {
        body.className = `${BASE} ${padding}`;
        inner.innerHTML = view.html;
        settleProgress(inner);
        talk();

        return;
    }

    inner.style.transition = 'opacity .12s ease, transform .12s ease';
    inner.style.opacity = '0';
    inner.style.transform = 'translateY(-3px)';

    setTimeout(() => {
        if (token !== drawToken || !body) {
            return;
        }

        const from = inner.offsetHeight;

        inner.style.transition = 'none';
        inner.style.overflow = 'hidden';
        inner.style.height = 'auto';
        body.className = `${BASE} ${padding}`;
        inner.innerHTML = view.html;
        settleProgress(inner);

        const to = inner.offsetHeight;

        inner.style.height = `${from}px`;
        inner.style.transform = 'translateY(6px)';
        void inner.offsetHeight;

        let started = false;
        const grow = () => {
            if (started || token !== drawToken || !body) {
                return;
            }

            started = true;
            inner.style.transition = 'height .38s cubic-bezier(.2,.8,.2,1), opacity .24s ease .05s, transform .34s cubic-bezier(.2,.8,.2,1)';
            inner.style.height = `${to}px`;
            inner.style.opacity = '1';
            inner.style.transform = 'none';
        };

        /* A background tab pauses animation frames: the timer makes sure the text still appears. */
        requestAnimationFrame(grow);
        setTimeout(grow, 90);

        setTimeout(() => {
            if (token === drawToken && body) {
                inner.style.height = '';
                inner.style.overflow = '';
            }
        }, 420);

        talk();
    }, 120);
};

/* The highlighted element: the ring and the four blocking panels follow it every frame, so nothing lags behind a scroll. */
const setTarget = (target) => {
    if (target === state.target) {
        return;
    }

    state.target = target;
    animateUntil = performance.now() + 500;

    if (target && !scrolledFor.has(target)) {
        scrolledFor.add(target);

        const rect = target.getBoundingClientRect();
        const margin = 90;

        if (rect.top < margin || rect.bottom > window.innerHeight - margin) {
            target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
    }
};

const follow = () => {
    if (!state.active || !ring) {
        return;
    }

    const target = state.target;

    if (target && !visible(target)) {
        state.target = null;
    }

    layoutDock();

    if (!state.target) {
        ring.style.opacity = '0';
        blockers.forEach((blocker) => {
            blocker.style.display = 'none';
        });
    } else {
        const rect = state.target.getBoundingClientRect();
        const pad = 6;
        const left = rect.left - pad;
        const top = rect.top - pad;
        const width = rect.width + pad * 2;
        const height = rect.height + pad * 2;
        const animating = ringArmed && ring.style.opacity === '1' && performance.now() < animateUntil;

        /* After a page change the spotlight is there at once, so the page does not flash undimmed. */
        ring.style.transition = !ringArmed && instantStart ? 'none' : animating ? 'left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),width .5s cubic-bezier(.2,.8,.2,1),height .5s cubic-bezier(.2,.8,.2,1),opacity .4s ease' : 'opacity .4s ease';
        ring.style.left = `${left}px`;
        ring.style.top = `${top}px`;
        ring.style.width = `${width}px`;
        ring.style.height = `${height}px`;
        ring.style.opacity = '1';

        if (!ringArmed) {
            requestAnimationFrame(() => requestAnimationFrame(() => {
                ringArmed = true;
            }));
        }

        const boxes = [
            [0, 0, window.innerWidth, Math.max(0, top)],
            [0, top + height, window.innerWidth, Math.max(0, window.innerHeight - top - height)],
            [0, top, Math.max(0, left), height],
            [left + width, top, Math.max(0, window.innerWidth - left - width), height],
        ];

        blockers.forEach((blocker, index) => {
            const [x, y, w, h] = boxes[index];

            blocker.style.display = w > 0 && h > 0 ? 'block' : 'none';
            blocker.style.left = `${x}px`;
            blocker.style.top = `${y}px`;
            blocker.style.width = `${w}px`;
            blocker.style.height = `${h}px`;
        });
    }

    frame = requestAnimationFrame(follow);
};

const render = () => {
    if (!state.active || !body) {
        return;
    }

    const progress = progressBar();

    if (state.collapsed) {
        const task = currentTask();

        setTarget(null);
        draw({ key: `collapsed-${task?.key}-${progress.done}`, compact: true, html: `<button type="button" data-expand class="flex w-full items-center gap-2 text-left text-sm font-medium"><span class="size-2 rounded-full bg-brand-500"></span><span class="flex-1 truncate">${escape(task?.title ?? 'Tutorial')}</span><span class="text-xs text-slate-400">${progress.done}/${progress.total}</span></button>` });

        return;
    }

    if (state.listing) {
        setTarget(null);
        draw({ key: `list-${progress.done}-${state.skipped.length}`, html: `${header(progress, 'Checklist')}<div class="max-h-72 overflow-y-auto pr-1">${checklist()}</div><div class="mt-3 flex items-center gap-2"><button type="button" data-back class="rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">Terug naar de taak</button><button type="button" data-reset class="rounded-full px-2 py-1.5 text-xs text-slate-400 hover:text-rose-600">Opnieuw beginnen</button></div>` });

        return;
    }

    if (state.celebrating) {
        setTarget(null);
        draw({ key: `done-${state.celebrating}`, talk: 1200, html: `${header(progress, 'Gelukt!')}<div class="flex items-center gap-3"><span class="grid size-10 place-items-center rounded-full bg-emerald-100 text-emerald-600"><svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><p class="text-sm font-semibold">${escape(state.celebrating)}</p></div>` });

        return;
    }

    const task = currentTask();

    if (!task) {
        const everything = tasks().length > 0 && tasks().every((item) => isDone(item) || state.skipped.includes(item.key));

        setTarget(null);
        draw({ key: `finished-${everything}`, talk: 1500, html: `${header(progress, 'Klaar')}<h2 class="text-base font-semibold tracking-tight">${everything ? 'Je hebt alles gedaan!' : 'Er is niets te doen'}</h2><p class="mt-1 text-sm text-slate-600">${everything ? 'Je hebt een heel bedrijf opgebouwd: klanten, medewerkers, een project, uren, facturen, verlof en verzuim. Nu kun je het echt gebruiken.' : 'Jouw rol heeft geen taken in deze tutorial.'}</p><button type="button" data-stop class="mt-3 rounded-full bg-brand-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-800">Sluiten</button>` });

        return;
    }

    const found = activeHint(task);
    const index = tasks().indexOf(task) + 1;
    let hintText = null;

    try {
        hintText = found ? (typeof found.hint.text === 'function' ? found.hint.text(found.target) : found.hint.text) : null;
    } catch {
        hintText = 'Doe de volgende stap op deze pagina.';
    }

    setTarget(found?.target ?? null);

    draw({
        key: `${task.key}|${found ? task.hints.indexOf(found.hint) : 'go'}|${hintText}`,
        talk: 1100,
        html: `${header(progress, `${task.chapter} · taak ${index} van ${progress.total}`)}
            <h2 class="text-base font-semibold tracking-tight">${escape(task.title)}</h2>
            <p class="mt-0.5 text-xs leading-relaxed text-slate-500">${escape(task.goal)}</p>
            <div class="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-sm leading-relaxed text-brand-800 ring-1 ring-inset ring-brand-100" data-hint>${found ? escape(hintText) : 'Open de juiste pagina. Ik breng je erheen.'}</div>
            <div class="mt-3 flex items-center justify-between gap-2">
                <button type="button" data-skip class="rounded-full px-2 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-700">Overslaan</button>
                ${found ? (found.hint.optional ? '<span class="text-[11px] text-slate-400">Mag leeg</span>' : '') : '<button type="button" data-go class="rounded-full bg-brand-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-800">Ga ernaartoe</button>'}
            </div>`,
    });
};

const fetchProgress = async () => {
    try {
        const response = await fetch(data.dataset.url, { credentials: 'same-origin', headers: { Accept: 'application/json' } });

        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
};

const poll = async () => {
    if (!state.active || document.hidden || polling_busy) {
        return;
    }

    polling_busy = true;

    const result = await fetchProgress();

    polling_busy = false;

    if (!result || !state.active) {
        return;
    }

    state.available = result.available;
    state.counts = result.counts;

    const before = currentTask();
    const newly = tasks().filter((task) => !isDone(task) && taskDone(task));

    writeState();

    if (newly.length === 0) {
        return;
    }

    newly.forEach((task) => state.done.push(task.key));
    writeState();

    const finishedChapter = before && !tasks().some((task) => task.chapter === before.chapter && !isDone(task) && !state.skipped.includes(task.key));
    const all = !currentTask();

    state.celebrating = newly[0].title;
    window.dispatchEvent(new Event('wolf:happy'));
    render();

    if (finishedChapter || all) {
        setTimeout(celebrate, 400);
    }

    setTimeout(() => {
        state.celebrating = false;
        render();
    }, all ? 2600 : 2000);
};

const onCardClick = async (event) => {
    const target = event.target;
    const act = (name) => target.closest(`[data-${name}]`);

    if (act('stop')) {
        stop();
    } else if (act('collapse') || act('expand')) {
        state.collapsed = Boolean(act('collapse'));
        writeState();
        render();
    } else if (act('list') || act('back')) {
        state.listing = Boolean(act('list'));
        render();
    } else if (act('reset')) {
        await reset();
    } else if (act('skip')) {
        const task = currentTask();

        if (task) {
            state.skipped.push(task.key);
            writeState();
            render();
        }
    } else if (act('go')) {
        const task = currentTask();
        const url = task ? await destination(task.go) : null;

        if (url) {
            location.href = url;
        } else if (task) {
            const hint = body?.querySelector('[data-hint]');

            if (hint) {
                hint.textContent = task.needs ?? 'Dit kan nog niet. Doe eerst de vorige taken.';
            }
        }
    }
};

const onKey = (event) => {
    if (state.active && event.key === 'Escape' && !document.querySelector('dialog[open]')) {
        stop();
    }
};

const onVisible = () => {
    if (!document.hidden) {
        poll();
    }
};

const onResize = () => {
    dockKey = '';
    layoutDock();
    render();
};

const listen = () => {
    const refresh = () => setTimeout(render, 30);
    const typed = () => {
        typedAt = Date.now();
    };

    document.addEventListener('input', typed, true);

    ['input', 'change', 'click'].forEach((name) => document.addEventListener(name, refresh, true));
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisible);
    document.addEventListener('keydown', onKey);
    card.addEventListener('click', onCardClick);

    observers.push(() => {
        ['input', 'change', 'click'].forEach((name) => document.removeEventListener(name, refresh, true));
        document.removeEventListener('input', typed, true);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisible);
        document.removeEventListener('keydown', onKey);
    });
};

function stop(keepState = false) {
    state.active = false;
    clearInterval(loop);
    clearInterval(polling);
    cancelAnimationFrame(frame);
    observers.forEach((undo) => undo());
    observers = [];
    [...blockers, ring, card].forEach((element) => {
        try {
            element?.hidePopover?.();
        } catch {
            /* not open */
        }

        element?.remove();
    });
    card = ring = body = null;
    blockers = [];
    dockReady = false;
    dockKey = '';
    dockPosition = 'BR';
    shownKey = null;
    state.target = null;
    drawToken++;

    if (!keepState) {
        writeState();
    }

    window.wolfControl?.release();
}

async function reset() {
    localStorage.removeItem(KEY);
    state.done = [];
    state.skipped = [];
    state.baseline = {};
    state.listing = false;
    state.celebrating = false;
    stop(true);
    await begin(true);
}

const run = (instant) => {
    state.active = true;
    localStorage.setItem(OFFERED, '1');
    writeState();
    mount(instant);
    listen();
    loop = setInterval(render, 300);
    polling = setInterval(poll, 3000);
    frame = requestAnimationFrame(follow);
    render();
    setTimeout(poll, instant ? 200 : 600);
};

const begin = async (fresh = false) => {
    if (state.active || state.starting) {
        return;
    }

    state.starting = true;

    const saved = fresh ? null : readState();

    /* A tutorial that was open on the previous page comes back instantly from the saved state, without waiting for the network. */
    if (saved?.active && saved.available) {
        state.available = saved.available;
        state.counts = saved.counts ?? {};
        state.baseline = saved.baseline ?? {};
        state.done = saved.done ?? [];
        state.skipped = saved.skipped ?? [];
        state.collapsed = saved.collapsed ?? false;
        state.starting = false;
        run(true);

        return;
    }

    const result = await fetchProgress();

    if (!result) {
        state.starting = false;

        return;
    }

    state.available = result.available;
    state.counts = result.counts;
    state.baseline = saved?.baseline ?? { ...result.counts };
    state.done = saved?.done ?? [];
    state.skipped = saved?.skipped ?? [];
    state.collapsed = saved?.collapsed ?? false;
    state.starting = false;
    run(false);
};

/* A friendly first-time offer, once per browser. */
const offer = () => {
    if (localStorage.getItem(OFFERED) || readState() || window.innerWidth < 720) {
        return;
    }

    setTimeout(() => {
        if (state.active) {
            return;
        }

        const invitation = el(`
            <div class="fixed bottom-24 right-6 z-[55] w-72 translate-y-2 rounded-2xl bg-white p-4 opacity-0 shadow-2xl ring-1 ring-slate-200 transition duration-500">
                <p class="text-sm font-semibold">Hoi, ik ben Wolfje!</p>
                <p class="mt-1 text-sm text-slate-600">Zal ik je helpen alles op te zetten? We maken samen een klant, een project, uren en een factuur. Jij doet het, ik wijs de weg.</p>
                <div class="mt-3 flex justify-end gap-2">
                    <button type="button" data-later class="rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">Later</button>
                    <button type="button" data-yes class="rounded-full bg-brand-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-800">Ja, graag</button>
                </div>
            </div>`);

        document.body.append(invitation);
        requestAnimationFrame(() => invitation.classList.remove('translate-y-2', 'opacity-0'));
        window.dispatchEvent(new Event('wolf:happy'));

        const close = () => {
            localStorage.setItem(OFFERED, '1');
            invitation.classList.add('translate-y-2', 'opacity-0');
            setTimeout(() => invitation.remove(), 500);
        };

        invitation.querySelector('[data-later]').addEventListener('click', close);
        invitation.querySelector('[data-yes]').addEventListener('click', () => {
            close();
            begin();
        });
    }, 3500);
};

window.addEventListener('tutorial:start', () => begin());
window.tutorialDebug = { TASKS, findTarget, path, poll, state };

document.addEventListener('click', (event) => {
    if (event.target.closest('[data-tutorial-start]')) {
        event.preventDefault();
        begin();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    if (!data) {
        return;
    }

    /* Only a tutorial that is still open comes back on the next page. A closed one keeps its progress for the next start. */
    if (readState()?.active) {
        begin();
    } else {
        offer();
    }
});
