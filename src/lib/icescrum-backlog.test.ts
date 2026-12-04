import { describe, expect, it } from "vitest";
import { type IceState, parseBacklog, planExport, storyDescription, storyNotes, writeBackIds } from "./icescrum-backlog";

// Backlog di PSW I01 (progetto di prova): 7 Feature, 18 storie, stime in SP, sprint 1–5.
const PSW = `us_id,epic_id,feature_id,feature_nome,titolo,as_a,i_want,so_that,uc_ref,bn_ref,moscow,complessita,stima,unita_stima,dipende_da,rischio_disegno,rischio_ref,sprint,stato_dor,note,icescrum_id,icescrum_uid
F01-US01,E01,F01,"Ricerca e prenotazione","Cercare sale e postazioni libere","Dipendente","trovare sale e postazioni libere per sede piano data e fascia oraria","prenotare senza cercare a mano",F01-UC01,BN-01;BN-02,M,Media,5,SP,F05-US01,SI,,1,Da definire,"NFR-01 tempo di ricerca sotto 2 s al picco: possibile impatto sul design",,
F01-US02,E01,F01,"Ricerca e prenotazione","Prenotare una sala per una fascia","Dipendente","prenotare una sala libera per una fascia tra 30 minuti e una giornata","avere la sala per la riunione senza conflitti",F01-UC02,BN-01;BN-02,M,Alta,8,SP,F01-US01,NO,,1,Da definire,"Conflitto di conferma concorrente (criterio 4). Ricorrenza in F01-US03",,
F01-US03,E01,F01,"Ricerca e prenotazione","Prenotare una sala ricorrente","Dipendente","ripetere la prenotazione di una sala ogni settimana","non rifare ogni volta la stessa prenotazione",F01-UC02,BN-01;BN-02,M,Media,5,SP,F01-US02,NO,,3,Da definire,"Split per variante di flusso di F01-UC02 (criterio 3, REQ-05)",,
F01-US04,E01,F01,"Ricerca e prenotazione","Prenotare una postazione","Dipendente","prenotare una postazione libera per mezza giornata o giornata intera","avere un posto di lavoro nel giorno scelto",F01-UC03,BN-01;BN-02,M,Media,5,SP,F01-US01,NO,,2,Da definire,"BR-01: una postazione al giorno, anticipo massimo due settimane",,
F01-US05,E01,F01,"Ricerca e prenotazione","Prenotare per colleghi e ospiti esterni","Reception","prenotare una sala o una postazione per un collega della sede o per un ospite esterno","gestire colleghi e ospiti senza che prenotino da soli",F01-UC04,BN-01;BN-02,M,Media,5,SP,"F05-US01;F01-US02;F01-US04",NO,,2,Da definire,"Ospite esterno solo su sala (criterio 4). Usa il ruolo reception di F05-US01",,
F02-US01,E01,F02,"Mappa dei piani","Vedere la disponibilità sulla mappa","Dipendente","vedere sulla mappa del piano quali risorse sono libere, occupate o mie","scegliere una risorsa a colpo d'occhio",F02-UC01,BN-01;BN-02,S,Alta,8,SP,"F01-US02;F01-US04",SI,,4,Da definire,"NFR-02 aggiornamento mappa entro 5 s: possibile impatto sul design. Planimetria in input, digitalizzazione fuori perimetro",,
F02-US02,E01,F02,"Mappa dei piani","Prenotare dalla mappa","Dipendente","prenotare una risorsa libera direttamente dalla mappa","non tornare alla ricerca",F02-UC02,BN-01;BN-02,S,Media,5,SP,F02-US01,NO,,4,Da definire,"Stesse regole di F01-US02 e F01-US04",,
F03-US01,E01,F03,"Check-in e rilascio","Fare il check-in con QR code in sala","Dipendente","inquadrare il QR code della sala prenotata","confermare la mia presenza",F03-UC01,BN-01,M,Media,5,SP,F01-US02,NO,,2,Da definire,"Check-in solo per le sale (BR-03)",,
F03-US02,E01,F03,"Check-in e rilascio","Check-in della reception per conto di altri","Reception","registrare il check-in per conto della persona intestataria di una sala","gestire i check-in di chi non può farlo da solo",F03-UC02,BN-01,M,Bassa,3,SP,"F01-US02;F05-US01",NO,,3,Da definire,"",,
F03-US03,E01,F03,"Check-in e rilascio","Rilascio automatico della sala senza check-in","Dipendente organizzatore","essere avvisato quando la sala non confermata viene liberata","rendere la sala di nuovo prenotabile",F03-UC03,BN-01,M,Alta,8,SP,F01-US02,NO,,2,Da definire,"Job di rilascio a 15 minuti e invio email. Verificare in T4.2 che chiuda in uno sprint",,
F04-US01,E01,F04,"Integrazione Outlook","Prenotazione nel calendario Outlook","Dipendente","vedere nel mio calendario Outlook le prenotazioni fatte nel portale","non avere doppie agende",F04-UC01,BN-02,S,Alta,8,SP,"F01-US02;F05-US01",SI,,4,Da definire,"Sale come caselle risorsa Exchange, bidirezionale. Contratto da verificare in T2.2. Verificare in T4.2 che chiuda in uno sprint",,
F05-US01,E01,F05,"Accessi e ruoli","Accesso con account aziendale e ruolo da gruppo","Dipendente","accedere con l'account aziendale Microsoft Entra ID senza credenziali del portale e ricevere il ruolo dai gruppi","entrare subito con il ruolo giusto senza assegnazione manuale",F05-UC01,BN-02,M,Alta,8,SP,,SI,,1,Da definire,"Gruppi Entra ID per ruolo: NON PRESENTE IN T1.4, da chiarire in T2.2. Log accessi 12 mesi (NFR-05)",,
F05-US02,E01,F05,"Accessi e ruoli","Gestire la propria sede","Facility manager","gestire sale postazioni e regole della mia sede","tenere aggiornate le risorse senza passare dall'amministratore",F05-UC02,BN-02,M,Media,5,SP,F05-US01,NO,,3,Da definire,"Nessun accesso alle altre sedi (criterio 2)",,
F05-US03,E01,F05,"Accessi e ruoli","Configurare il sistema e le sedi","Amministratore","configurare ogni parte del sistema, comprese le sedi","avere il controllo di sedi e impostazioni generali",F05-UC03,BN-02,M,Media,5,SP,F05-US01,NO,,3,Da definire,"",,
F06-US01,E01,F06,"Report di occupazione","Vedere il report mensile per sede","Facility manager o Direzione","vedere occupazione, no-show e fasce più richieste di una sede nel mese","decidere sugli spazi con dati reali",F06-UC01,BN-03,S,Alta,8,SP,"F01-US02;F03-US03",NO,,5,Da definire,"Solo dati aggregati (BR-04), conservazione 13 mesi (NFR-06). Verificare in T4.2 che chiuda in uno sprint",,
F06-US02,E01,F06,"Report di occupazione","Esportare il report in CSV","Facility manager o Direzione","esportare il report mese in CSV","lavorare i dati fuori dal portale",F06-UC02,BN-03,S,Bassa,2,SP,F06-US01,NO,,5,Da definire,"Stessi dati del report, senza nominativi",,
F07-US01,E01,F07,"Interfaccia bilingue","Interfaccia nella lingua del profilo Microsoft","Dipendente","vedere il portale nella lingua del mio profilo Microsoft al primo accesso","usarlo subito senza cambiare nulla",F07-UC01,BN-02,S,Media,5,SP,F05-US01,NO,,3,Da definire,"Lingue italiano e inglese (REQ-21)",,
F07-US02,E01,F07,"Interfaccia bilingue","Cambiare lingua","Dipendente","cambiare la lingua del portale tra italiano e inglese","usarlo nella lingua che preferisco",F07-UC01,BN-02,S,Bassa,2,SP,F07-US01,NO,,4,Da definire,"REQ-22",,
`;

// iceScrum vuoto, con i sei sprint della release scelta.
const EMPTY: IceState = {
  features: [],
  stories: [],
  sprints: [1, 2, 3, 4, 5, 6].map((orderNumber) => ({ id: 100 + orderNumber, orderNumber })),
};

function rowsOf(text: string) {
  const parsed = parseBacklog(text);
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed.rows;
}

describe("parseBacklog", () => {
  it("legge le righe del backlog di PSW", () => {
    const rows = rowsOf(PSW);
    expect(rows).toHaveLength(18);
    expect(rows[4]).toMatchObject({
      usId: "F01-US05",
      featureId: "F01",
      estimate: 5,
      unit: "SP",
      sprint: 2,
      dependsOn: ["F05-US01", "F01-US02", "F01-US04"],
    });
  });

  it("rifiuta un'intestazione diversa dallo Schema v1.0", () => {
    expect(parseBacklog(PSW.replace("us_id,epic_id", "us_id,epica"))).toHaveProperty("error");
    expect(parseBacklog("")).toHaveProperty("error");
  });

  it("legge la stima con la virgola e lascia null quella vuota", () => {
    const rows = rowsOf(PSW.replace(",M,Media,5,SP,F05-US01,", ",M,Media,\"0,5\",gg,F05-US01,").replace(",M,Alta,8,SP,F01-US01,", ",M,Alta,,,F01-US01,"));
    expect(rows[0]).toMatchObject({ estimate: 0.5, unit: "gg" });
    expect(rows[1].estimate).toBeNull();
  });
});

// Le storie del piano sono in ordine di dipendenza, non di CSV: si cercano per ID.
const story = (plan: ReturnType<typeof planExport>, usId: string) => plan.stories.find((s) => s.usId === usId)!;

describe("planExport", () => {
  it("PSW I01 su iceScrum vuoto: 7 Feature, 18 storie negli sprint 1–5", () => {
    const plan = planExport(rowsOf(PSW), "I01", EMPTY);
    expect(plan.features.map((f) => f.name)).toEqual([
      "F01 Ricerca e prenotazione",
      "F02 Mappa dei piani",
      "F03 Check-in e rilascio",
      "F04 Integrazione Outlook",
      "F05 Accessi e ruoli",
      "F06 Report di occupazione",
      "F07 Interfaccia bilingue",
    ]);
    expect(plan.features.every((f) => f.existingId === null)).toBe(true);
    expect(plan.stories).toHaveLength(18);
    expect(plan.skipped).toEqual([]);
    expect(story(plan, "F01-US01")).toMatchObject({
      usId: "F01-US01",
      tag: "dst:F01-US01",
      featureCode: "F01",
      name: "Cercare sale e postazioni libere",
      effort: 5,
      sprintId: 101,
      dependsOn: "F05-US01",
    });
    expect(new Set(plan.stories.map((s) => s.sprintId))).toEqual(new Set([101, 102, 103, 104, 105]));
    // Solo l'avviso sulle dipendenze multiple.
    expect(plan.warnings).toEqual([
      "Più dipendenze: in iceScrum va solo la prima, le altre restano nelle note (F01-US05, F02-US01, F03-US02, F04-US01, F06-US01).",
    ]);
  });

  it("crea ogni storia dopo quella da cui dipende, e per il resto tiene l'ordine del CSV", () => {
    const order = planExport(rowsOf(PSW), "I01", EMPTY).stories.map((s) => s.usId);
    // Nel CSV F01-US01 è la prima riga ma dipende da F05-US01: stesso sprint, quindi va creata dopo.
    expect(order.slice(0, 3)).toEqual(["F05-US01", "F01-US01", "F01-US02"]);
    for (const s of planExport(rowsOf(PSW), "I01", EMPTY).stories)
      if (s.dependsOn) expect(order.indexOf(s.dependsOn)).toBeLessThan(order.indexOf(s.usId));
    // Un ciclo non blocca il piano: le storie restano tutte.
    const cycle = rowsOf(PSW).map((row) => (row.usId === "F05-US01" ? { ...row, dependsOn: ["F01-US01"] } : row));
    expect(planExport(cycle, "I01", EMPTY).stories).toHaveLength(18);
  });

  it("da I02 l'intervento entra in tag e nome della Feature", () => {
    const plan = planExport(rowsOf(PSW), "I02", EMPTY);
    expect(story(plan, "F01-US01")).toMatchObject({ tag: "dst:I02-F01-US01", featureCode: "I02-F01" });
    expect(plan.features[0]).toMatchObject({ code: "I02-F01", name: "I02-F01 Ricerca e prenotazione" });
    // Le storie di I01 già in iceScrum non contano come già inviate.
    const withI01 = { ...EMPTY, stories: [{ id: 1, uid: 1, name: "Altra", state: 4, tags: ["dst:F01-US01"], permalink: "p" }] };
    expect(planExport(rowsOf(PSW), "I02", withI01).stories).toHaveLength(18);
  });

  it("riusa la Feature che in iceScrum inizia con lo stesso codice", () => {
    const ice = { ...EMPTY, features: [{ id: 7, name: "F01 Ricerca (rinominata)" }, { id: 8, name: "F010 Altro" }] };
    const plan = planExport(rowsOf(PSW), "I01", ice);
    expect(plan.features[0]).toMatchObject({ code: "F01", existingId: 7 });
    expect(plan.features[1].existingId).toBeNull();
  });

  it("stima in giorni: va in iceScrum come numero, l'unità nelle note, avviso se mescolata a SP", () => {
    const rows = rowsOf(PSW.replace(",M,Media,5,SP,F05-US01,", ",M,Media,\"0,5\",gg,F05-US01,"));
    const plan = planExport(rows, "I01", EMPTY);
    expect(story(plan, "F01-US01").effort).toBe(0.5);
    expect(story(plan, "F01-US01").notes).toContain("Stima in: gg");
    expect(plan.warnings.some((w) => w.includes("mescola unità di stima"))).toBe(true);
  });

  it("senza stima o senza sprint la storia non si pianifica e l'anteprima lo dice", () => {
    const rows = rowsOf(
      PSW.replace(",M,Media,5,SP,F05-US01,SI,,1,", ",M,Media,,,F05-US01,SI,,1,")
        .replace(",M,Alta,8,SP,F01-US01,NO,,1,", ",M,Alta,8,SP,F01-US01,NO,,,")
        .replace(",M,Media,5,SP,F01-US02,NO,,3,", ",M,Media,5,SP,F01-US02,NO,,9,"),
    );
    const plan = planExport(rows, "I01", EMPTY);
    expect(["F01-US01", "F01-US02", "F01-US03"].map((id) => story(plan, id)).map((s) => [s.effort, s.sprintId])).toEqual([
      [null, null],
      [8, null],
      [5, null],
    ]);
    expect(plan.warnings).toContain("Senza stima, restano Accepted e non si pianificano: F01-US01.");
    expect(plan.warnings).toContain("Senza sprint, restano nel backlog: F01-US02.");
    expect(plan.warnings).toContain("Lo sprint indicato non c'è nella release scelta, restano nel backlog: F01-US03.");
  });

  it("taglia il titolo a 99 caratteri e avvisa", () => {
    const long = "T".repeat(120);
    const plan = planExport(rowsOf(PSW.replace("Cercare sale e postazioni libere", long)), "I01", EMPTY);
    expect(story(plan, "F01-US01").name).toHaveLength(99);
    expect(plan.warnings).toContain("Nome tagliato a 99 caratteri: F01-US01.");
  });

  it("avvisa se un titolo è già usato, nel CSV o in iceScrum", () => {
    const ice = { ...EMPTY, stories: [{ id: 1, uid: 1, name: "Cambiare lingua", state: 2, tags: [], permalink: "p" }] };
    const rows = rowsOf(PSW.replace("Prenotare una postazione", "Prenotare una sala ricorrente"));
    expect(planExport(rows, "I01", ice).warnings).toContain(
      "Titolo già usato da un'altra storia: iceScrum non accetta doppioni, non verranno create (F01-US04, F07-US02).",
    );
  });

  it("secondo invio: con gli ID nel CSV non crea niente", () => {
    const rows = rowsOf(PSW);
    const ids = new Map(rows.map((row, index) => [row.usId, { id: 500 + index, uid: index + 1 }]));
    const plan = planExport(rowsOf(writeBackIds(PSW, ids)), "I01", EMPTY);
    expect(plan.stories).toEqual([]);
    expect(plan.features).toEqual([]);
    expect(plan.skipped).toHaveLength(18);
    expect(plan.skipped[0]).toMatchObject({ usId: "F01-US01", reason: "csv", id: 500, uid: 1 });
  });

  it("invio interrotto: la storia già in iceScrum si ritrova dal tag, non si completa e il suo ID torna nel CSV", () => {
    const ice = {
      ...EMPTY,
      stories: [
        { id: 900, uid: 12, name: "Già inviata 1", state: 4, tags: ["dst:F01-US01"], permalink: "https://ice/p/X-12" },
        // Creata e accettata, poi l'invio si è fermato: il CSV la vuole pianificata.
        { id: 901, uid: 13, name: "Già inviata 2", state: 2, tags: ["altro", "dst:F01-US02"], permalink: "https://ice/p/X-13" },
      ],
    };
    const plan = planExport(rowsOf(PSW), "I01", ice);
    expect(plan.stories).toHaveLength(16);
    expect(plan.skipped).toEqual([
      { usId: "F01-US01", reason: "tag", id: 900, uid: 12, state: 4, permalink: "https://ice/p/X-12", incomplete: false },
      { usId: "F01-US02", reason: "tag", id: 901, uid: 13, state: 2, permalink: "https://ice/p/X-13", incomplete: true },
    ]);
    expect(plan.warnings.some((w) => w.includes("da completare lì") && w.includes("F01-US02"))).toBe(true);
  });
});

describe("testi della storia", () => {
  it("descrizione «come / voglio / per» e note con tutte le dipendenze", () => {
    const row = rowsOf(PSW)[4];
    expect(storyDescription(row)).toBe(
      "Come Reception\nvoglio prenotare una sala o una postazione per un collega della sede o per un ospite esterno\nper gestire colleghi e ospiti senza che prenotino da soli",
    );
    expect(storyNotes(row)).toBe(
      [
        "Ospite esterno solo su sala (criterio 4). Usa il ruolo reception di F05-US01",
        "UC: F01-UC04 · BN: BN-01;BN-02",
        "MoSCoW: M · Complessità: Media · Stima in: SP",
        "Rischio di disegno: NO",
        "Dipende da: F05-US01, F01-US02, F01-US04",
      ].join("\n\n"),
    );
  });
});

describe("writeBackIds", () => {
  const ids = new Map([
    ["F01-US01", { id: 92874, uid: 1 }],
    ["F03-US02", { id: 92900, uid: 9 }],
  ]);

  it("cambia solo gli ultimi due campi delle righe indicate", () => {
    const written = writeBackIds(PSW, ids);
    const before = PSW.split("\n");
    const after = written.split("\n");
    expect(after).toHaveLength(before.length);
    after.forEach((line, index) => {
      if (line.startsWith("F01-US01,")) expect(line).toBe(`${before[index].slice(0, -1)}92874,1`);
      else if (line.startsWith("F03-US02,")) expect(line).toBe(`${before[index].slice(0, -1)}92900,9`);
      else expect(line).toBe(before[index]);
    });
    expect(rowsOf(written)[0]).toMatchObject({ icescrumId: "92874", icescrumUid: "1" });
  });

  it("tiene BOM e fine riga CRLF", () => {
    const crlf = `﻿${PSW.replace(/\n/g, "\r\n")}`;
    const written = writeBackIds(crlf, ids);
    expect(written.startsWith("﻿us_id,")).toBe(true);
    expect(written.split("\r\n")).toHaveLength(crlf.split("\r\n").length);
    expect(written).toContain("\"NFR-01 tempo di ricerca sotto 2 s al picco: possibile impatto sul design\",92874,1\r\n");
  });

  it("senza ID da riportare il file resta identico", () => {
    expect(writeBackIds(PSW, new Map())).toBe(PSW);
  });
});
