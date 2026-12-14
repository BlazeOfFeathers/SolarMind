# ☀️ SolarMind

**Slimme sturing van je zonne-overschot in Home Assistant.** SolarMind volgt je zonnepanelen en je energiemeter en stuurt het overschot naar je verbruikers (boilers, laadpaal, ...) in de volgorde die jij kiest. Alles stel je in via een eigen paneel in Home Assistant, zonder YAML. De opzet is geïnspireerd op [RoomMind](https://github.com/snazzybean/roommind).

## Wat het doet

- **Verbruikers dynamisch toevoegen** in het paneel: aan/uit-verbruikers (boiler op een slimme stekker) en regelbare verbruikers (EV, laadstroom in ampère).
- **Prioriteit met drag & drop.** De bovenste verbruiker krijgt het overschot eerst.
- **Modus per verbruiker**
  - *Enkel zon*: draait alleen op overschot.
  - *Zon + nacht*: draait op zon en vult 's nachts aan van het net als er overdag te weinig zon was (drempel in kWh, temperatuur of batterij-%, eventueel overgeslagen als de voorspelling voor morgen goed is).
  - *Altijd aan* of *Uit*.
- **Hysterese**: start- en stopvertraging, minimale aan- en uit-tijd en een kleine toegelaten afname, zodat een wolk niet alles aan/uit laat klikken.
- **Detectie van een volle boiler**: als de stekker aan staat maar de boiler niets meer trekt (thermostaat), gaat het vrijgekomen overschot naar de volgende verbruiker.
- **Capaciteitstarief (piekbewaking)**: SolarMind houdt het kwartiergemiddelde van je afname bij en schakelt verbruikers af, of verlaagt de laadstroom, voordat je maandpiek stijgt.
- **Legionellacyclus** voor boilers met een temperatuursensor.
- **EV**: laadstroom volgt het overschot (1 of 3 fasen), minimum-%, in de modus Zon een minimaal laadvermogen dat je op het kaartje instelt (bij weinig zon aangevuld van het net), in de modus Aan een laadstroom naar keuze (op het kaartje of met de `number`-entity *Laadstroom bij Aan*; standaard de maximale stroom, de piekbewaking kan hem nog verlagen), nachtladen tot een doel-%, en de resterende laadtijd tot 100% en tot de laadlimiet van de auto (batterijcapaciteit wordt geleerd uit je laadsessies). Je kan de Tesla rechtstreeks via de [Tesla BLE HTTP proxy](https://github.com/wimaha/TeslaBleHttpProxy) aansturen, of via bestaande HA-entities (laadschakelaar + laadstroom).
- **Thuisbatterij** als verbruiker die ook kan leveren (zie hieronder).
- **Prijzen**: vast (met dag- en nachttarief), uit een sensor, of de spotprijs (Nord Pool, ENTSO-e, ...) met de formule van je contract: per kwartier (dynamisch) of als maandgemiddelde (variabel). Elke kWh wordt geboekt tegen de prijs van dat moment.
- **Besparing in euro**: wat de zon je opbrengt per dag, maand, jaar en in totaal, de terugverdientijd van je installatie, de kost van je capaciteitstarief en wat de piekbewaking je bespaarde. Export naar CSV.
- **Goedkope stroom**: bij een lage of negatieve prijs draaien verbruikers in een zonmodus van het net; de planner zoekt de goedkoopste kwartieren.
- **Vakantiemodus**: boilers krijgen alleen zon tot de nacht voor je terugkomt.
- **Analytics** per verbruiker en voor het hele huis: tijdlijn met zon/net-verdeling en waarom iets aan of uit ging, samenvatting (kWh, aandeel zon, looptijd, starts, kosten en besparing), per dag, per maand en jaar, dagritme, laadsessies, kwartierpieken en een tariefvergelijking.
- **Entities** per verbruiker (modus-select, vermogen, energie vandaag, aandeel zon, besparing, status, actief) en voor het huis (overschot, kwartiergemiddelde, maandpiek, prijs nu, kosten en besparing, terugverdiend, ...), voor je dashboards en automaties.

- **Zonnevoorspelling** (Solcast / Forecast.Solar), in te stellen onder *Instellingen → Zonnevoorspelling*:
  - *Auto voor boilers op een zonnige dag*: komt er vandaag nog genoeg zon om de boilers later te vullen, dan krijgt de auto het overschot eerst. Zakt de voorspelling onder wat de boilers nog nodig hebben, dan geldt weer je gewone volgorde.
  - *Minimaal laadvermogen wacht op de zon*: in modus Zon vult de auto zijn minimale laadvermogen niet aan van het net zolang er vandaag nog genoeg zon verwacht wordt.
  - Je kiest op welk deel van de voorspelling SolarMind rekent (standaard 80%) en hoeveel zon het huis zelf nog opgebruikt. Het paneel toont wat SolarMind op dit moment beslist.
- **Meldingen** naar je gsm (Home Assistant-app): als de piekbewaking toestellen afschakelt en weer vrijgeeft, als de auto een laadopdracht weigert of klaar is met laden, als een verbruiker of de netmeter onbereikbaar is, en als je productiesensor zwijgt of een dag veel minder opbrengt dan voorspeld. In te stellen onder *Instellingen → Meldingen*, met een testknop.

## Installatie

1. HACS → Integraties → menu → *Aangepaste repositories* → voeg `https://github.com/BlazeOfFeathers/SolarMind` toe als *Integratie*.
2. Installeer **SolarMind** en herstart Home Assistant.
3. Instellingen → Apparaten & diensten → *Integratie toevoegen* → **SolarMind**.
4. Open **SolarMind** in de zijbalk:
   - *Instellingen*: kies je netvermogen-sensor (bv. P1 / HomeWizard, positief = afname) en optioneel je PV-sensor en voorspelling (Solcast / Forecast.Solar).
   - *Overzicht → Verbruiker toevoegen*: voeg je boilers en je laadpaal toe.

Handmatig kan ook: kopieer `custom_components/solarmind` naar je `config/custom_components`.

## Hoe de verdeling werkt

Elke 10 seconden:

1. `basis = netvermogen − vermogen van de gestuurde verbruikers` (wat het huis zou afnemen zonder je verbruikers; negatief = overschot).
2. Het overschot wordt van boven naar onder verdeeld. Een verbruiker die al draait, rekent met zijn gemeten vermogen.
3. Verbruikers die het net mogen gebruiken (*altijd aan*, nachtaanvulling, legionella, EV onder minimum-% of op minimaal laadvermogen) krijgen daarnaast de ruimte die de piekbewaking nog toelaat dit kwartier.
4. Start- en stopvertragingen en minimale looptijden worden toegepast. De piekbewaking grijpt meteen in.

## Voorspellend plannen (MPC)

Naar het voorbeeld van RoomMind: SolarMind voorspelt per kwartier je zon (Solcast `detailedForecast`, Open-Meteo `watts`/`wh_period`, of het dagtotaal gespreid over de dag) en je huisverbruik (geleerd per uur uit de laatste 14 dagen), plant de komende 36 uur voor elke verbruiker en plant elke minuut opnieuw. De gewone verdeling blijft elke 10 seconden sturen; de planning zegt haar alleen hoeveel netvermogen een verbruiker dit kwartier mag nemen.

Staat de hoofdschakelaar onder *Instellingen → Voorspellend plannen* uit, dan draait de planner in **proefmodus**: je ziet in Analytics wat hij zou doen, maar hij stuurt niets. Zet hem aan om de planning te laten uitvoeren. Elk onderdeel staat apart aan of uit:

- **Boilers** (Zon + nacht): 's nachts alleen het tekort bijvullen. De dagelijkse behoefte wordt geleerd uit de dagen dat de boiler vol raakte, of zelf ingesteld. Met een optionele temperatuursensor rekent SolarMind met inhoud × temperatuurstijging.
- **Auto**: nachtladen tot het doel-% alleen voor wat de zon niet geeft, gespreid over de nacht; met een **vertrektijd** (per auto, met dagen) minstens het gekozen % tegen dat uur.
- **Thuisbatterij** (Zon + nacht): 's nachts alleen bijladen wat de zon van morgen niet zal leveren.
- **Piekspreiding**: netenergie gaat naar de kwartieren met de laagste afname, onder je piekgrens.
- **Huisverbruik leren** of een vaste waarde.

In *Analytics* toont de kaart **Planning** vandaag (verwacht tegenover gemeten) en de komende uren als raster per uur, zoals het dagritme van RoomMind: per verbruiker wanneer hij zon of net krijgt.

## Prijzen en besparing

Onder *Instellingen → Prijzen* kies je hoe SolarMind een kWh prijst:

- **Vast**: één afname- en injectieprijs, eventueel met een laag tarief in een venster en/of het hele weekend (tweevoudige meter).
- **Sensor**: de prijs komt uit een sensor of `input_number` (een andere integratie, een template, ...). Prijzen per MWh of in cent worden omgerekend. Heeft de sensor ook prijslijsten in zijn attributen, dan plant SolarMind ermee.
- **Spotprijs**: de dagmarktprijs uit de **Nord Pool**-integratie van Home Assistant of uit een **prijssensor met attributen** (ENTSO-e, Nordpool uit HACS, ...), met de formule van je contract:

  ```
  afname  = (spot × factor + toeslag) × (1 + btw) + nettarieven en heffingen
  injectie = spot × factor − afhouding        (desgewenst nooit negatief)
  ```

  - *Per kwartier*: een dynamisch contract, de prijs van elk kwartier.
  - *Maandgemiddelde*: een variabel contract. Voor afname het rekenkundig gemiddelde (of gewogen naar je verbruik), voor injectie gewogen naar je zonneproductie (of rekenkundig). Tijdens de maand is dat gemiddelde voorlopig; begin volgende maand wordt de maand definitief en tegen die prijs opnieuw geboekt. Na een wijziging van de formule kan je een maand herberekenen.

  Voorbeeld van een Belgisch variabel contract: factor 1,085, toeslag 0, btw 6 %, nettarieven en heffingen 0,1194 €/kWh, injectie factor 0,96 en afhouding 0,01 €/kWh. Neem de getallen van je eigen contract en afrekening.

SolarMind boekt elke kWh tegen de prijs van dat moment, per dag. Een prijs wijzigen herschrijft het verleden dus niet. Dagen van vóór versie 0.3 worden eenmalig geschat tegen de vaste prijs (gemarkeerd als *geschat*).

**Besparing** = zelf verbruikte zonne-energie × afnameprijs + injectie × injectieprijs. Maandtotalen blijven voor altijd bewaard. Onder *Instellingen → Besparing* vul je in wat je al bespaarde vóór SolarMind en de kostprijs van je installatie; dan toont *Analytics* het totaal en de terugverdientijd. Onder *Kost capaciteitstarief* zie je de kost van je maandpiek en een schatting van wat de piekbewaking bespaarde (de piek mét het vermogen dat ze tegenhield).

**Tarief vergelijken** in *Analytics* prijst de energie van de gekozen periode (hoogstens de laatste 14 dagen) met een vaste prijs, per kwartier en als maandgemiddelde. Dezelfde energie, enkel een andere prijs: hoe SolarMind anders gestuurd zou hebben zit er niet in, want temperaturen en laadtoestanden kan je niet eerlijk naspelen.

**Goedkope stroom** (*Instellingen → Goedkope stroom*): zakt de afnameprijs onder je drempel (standaard 0, dus negatief), dan draaien verbruikers in modus Zon of Zon + nacht van het net: boilers tot ze vol zijn, de auto tot zijn laadlimiet, de thuisbatterij tot haar maximum. De piekbewaking blijft gelden. Met **goedkoopste kwartieren** (*Voorspellend plannen*) plaatst de planner netenergie in de goedkoopste kwartieren vóór de deadline zodra de prijs per kwartier verschilt.

## Vakantie

Met de **vakantiemodus** (schakelaar of *Instellingen → Vakantie*) krijgen boilers alleen zon: geen nachtaanvulling. Legionellabescherming blijft. Met een terugkeerdatum warmen ze de nacht ervoor weer gewoon op, en op die dag schakelt de modus zichzelf uit.

## Betrouwbaarheid

- **Gaten na een herstart**: stel onder *Instellingen → Energietellers* de kWh-tellers van je netmeter (afname en injectie) en omvormer in. SolarMind bewaart hun stand bij elke meting; na een herstart boekt het het verschil, gespreid over de tijd (volgens de 5-minutenstatistieken van de recorder als Home Assistant zelf bleef draaien, anders gelijkmatig) en tegen de prijs van dat moment.
- **Een dag herberekenen of wissen** (*Instellingen → Gegevens*): de huistotalen van een dag opnieuw uit de statistieken van de recorder.
- **Herstellingen** (*Instellingen → Systeem → Herstellingen*): een melding als een ingestelde sensor of schakelaar niet (meer) bestaat, als het teken van de netmeter omgekeerd lijkt (het huis zou minder dan niets verbruiken), of als de spotprijzen niet leesbaar zijn.
- **Diagnose**: *Apparaten & diensten → SolarMind → Diagnose downloaden* geeft instellingen, live toestand, prijzen en de staat van de geschiedenis (VIN en proxy-URL weggelaten).
- De minuutgegevens staan per dag in een eigen bestand: alleen dat van vandaag wordt herschreven.

## Integratie met Home Assistant

- **Sensoren** voor het huis: prijs nu (afname en injectie), afnamekost, injectie-opbrengst en zonbesparing vandaag, zonbesparing deze maand, dit jaar en totaal, kost capaciteitstarief deze maand, terugverdiend (%), voorspellingsfactor. Per verbruiker: besparing vandaag en dit jaar, zonaandeel dit jaar. Bedragen in de munteenheid van Home Assistant.
- **Langetermijnstatistieken** `solarmind:import_cost`, `solarmind:export_income` en `solarmind:solar_saving` (per uur). Te gebruiken in een statistiekgrafiek of als kosten en vergoeding in het Energie-dashboard. Bij een maandgemiddelde staan daar de voorlopige prijzen in; de analytics tonen de definitieve.
- **Schakelaars**: sturing aan/uit, vakantiemodus, draaien bij goedkope prijs.
- **Eigen icoon** in de integratielijst (vanaf Home Assistant 2026.3).

## Piekbewaking: SolarMind of een eigen automatisering

SolarMind bewaakt het capaciteitstarief zelf (*Instellingen → Capaciteitstarief*) en houdt rekening met elke verbruiker die het stuurt. Laat geen tweede automatisering dezelfde toestellen afschakelen: ze zouden elkaar tegenwerken. Toestellen die SolarMind niet stuurt, kan je wel met een eigen automatisering afschakelen; gebruik dan de sensoren *Kwartiergemiddelde afname*, *Verwachte kwartierafname* en *Piekgrens* van SolarMind als trigger.

## Thuisbatterij

Voeg een verbruiker toe met *Type: Thuisbatterij*. SolarMind stuurt elke cyclus één vermogen naar de batterij (+ laden, − ontladen) via entities van je omvormer-integratie (Huawei Solar, Sigenergy, Sungrow, Victron, Marstek, ...):

- **Uitlezen:** laadtoestand (%) en gemeten batterijvermogen, met keuze van het teken.
- **Sturen:** één `number` voor het vermogen (W of kW, met teken), of twee `number`s voor laad- en ontlaadvermogen. Optioneel een `select` die de omvormer in externe sturing zet en terug naar automatisch als SolarMind loslaat (modus Uit, verbruiker uitgeschakeld, sturing uit, geen netmeting of HA stopt).

Modi:

- *Zelfverbruik* (standaard): laadt met overschot op zijn plaats in de prioriteiten, en dekt 's avonds en 's nachts het huis.
- *Enkel zon*: laadt met overschot en ontlaadt alleen om een kwartierpiek op te vangen.
- *Zon + nacht*: zoals Zelfverbruik, en laadt 's nachts bij van het net tot het doel-% als de voorspelling voor morgen onder de drempel ligt.
- *Laden*: laadt meteen op vol vermogen tot het doel-%, ook van het net.
- *Uit*: SolarMind stuurt niets.

*Ontladen voor* bepaalt wat de batterij mag voeden: enkel het huis (standaard), huis + boilers, of alles (ook de auto). Een verbruiker in modus Zon krijgt nooit batterijstroom. Met *Piek opvangen* ontlaadt de batterij als het kwartiergemiddelde te hoog dreigt te worden, tot de piekreserve. Pas als de batterij dat niet meer kan, schakelt SolarMind verbruikers af. Netladen blijft altijd binnen de piekgrens.

In de analytics zie je geladen en ontladen kWh, het aandeel zon, het rendement, het aantal volle cycli en de besparing.

## Tesla via BLE HTTP proxy

Kies bij de verbruiker *Type: Laadpaal* en *Aansturing: Rechtstreeks via Tesla BLE HTTP proxy*, en vul de proxy-URL (bv. `http://192.168.1.50:8080`) en je VIN in. SolarMind leest `charge_state` elke minuut en gebruikt de commando's `charge_start`, `charge_stop` en `set_charging_amps`. Werkt je Tesla al in Home Assistant met een laadschakelaar en een laadstroom-`number`, dan kan je ook *Via Home Assistant entities* kiezen.

Tip: kies bij voorkeur ook een vermogenssensor (laadpaal of stekker). Dan rekent SolarMind met het echte vermogen in plaats van met ampère × spanning.

## Ontwikkeling

```bash
pip install -r requirements-dev.txt
pytest -q

cd frontend && npm install && npm run build   # bouwt custom_components/solarmind/frontend/solarmind-panel.js
```

**Nieuwe versie uitbrengen:** verhoog `version` in `manifest.json` en `VERSION` in `const.py`, en merge naar `main`. De workflow *Release* maakt dan automatisch de tag en GitHub-release `vX.Y.Z`, en HACS biedt de update aan.

## Op de planning

- Dashboardkaart.
