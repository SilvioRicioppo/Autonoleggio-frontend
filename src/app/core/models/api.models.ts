/** Data nel formato ISO yyyy-MM-dd (java.time.LocalDate). */
export type LocalDate = string;

// ---------- Enum ----------
export type TipoDocumento = 'PATENTE' | 'CARTA_IDENTITA' | 'PASSAPORTO';
export type StatoNoleggio = 'PRENOTATO' | 'IN_CORSO' | 'CONCLUSO' | 'ANNULLATO';
export type StatoPagamento = 'IN_ATTESA' | 'COMPLETATO' | 'FALLITO' | 'RIMBORSATO';
export type MetodoPagamento = 'CARTA_CREDITO' | 'CARTA_DEBITO' | 'PAYPAL' | 'BONIFICO' | 'CONTANTI';

export const TIPI_DOCUMENTO: TipoDocumento[] = ['PATENTE', 'CARTA_IDENTITA', 'PASSAPORTO'];
export const STATI_NOLEGGIO: StatoNoleggio[] = ['PRENOTATO', 'IN_CORSO', 'CONCLUSO', 'ANNULLATO'];
export const METODI_PAGAMENTO: MetodoPagamento[] = [
  'CARTA_CREDITO',
  'CARTA_DEBITO',
  'PAYPAL',
  'BONIFICO',
  'CONTANTI',
];

export type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral';

export const TIPO_DOCUMENTO_LABEL: Record<TipoDocumento, string> = {
  PATENTE: 'Patente di guida',
  CARTA_IDENTITA: "Carta d'identità",
  PASSAPORTO: 'Passaporto',
};

export const STATO_NOLEGGIO_META: Record<StatoNoleggio, { label: string; tone: Tone }> = {
  PRENOTATO: { label: 'Prenotato', tone: 'info' },
  IN_CORSO: { label: 'In corso', tone: 'warn' },
  CONCLUSO: { label: 'Concluso', tone: 'ok' },
  ANNULLATO: { label: 'Annullato', tone: 'neutral' },
};

export const STATO_PAGAMENTO_META: Record<StatoPagamento, { label: string; tone: Tone }> = {
  IN_ATTESA: { label: 'In attesa', tone: 'warn' },
  COMPLETATO: { label: 'Completato', tone: 'ok' },
  FALLITO: { label: 'Fallito', tone: 'danger' },
  RIMBORSATO: { label: 'Rimborsato', tone: 'neutral' },
};

export const METODO_PAGAMENTO_META: Record<
  MetodoPagamento,
  { label: string; hint: string; icon: string }
> = {
  CARTA_CREDITO: { label: 'Carta di credito', hint: 'Addebito immediato', icon: '💳' },
  CARTA_DEBITO: { label: 'Carta di debito', hint: 'Addebito immediato', icon: '💳' },
  PAYPAL: { label: 'PayPal', hint: 'Addebito immediato', icon: '🅿️' },
  BONIFICO: { label: 'Bonifico bancario', hint: 'Da confermare a incasso avvenuto', icon: '🏦' },
  CONTANTI: { label: 'Contanti', hint: 'Si paga al ritiro, conferma in filiale', icon: '💶' },
};

// ---------- Veicoli ----------
export interface VeicoloSummary {
  id: number;
  marca: string;
  modello: string;
  nomeSegmento: string;
  tariffaGiornaliera: number;
  cittaFiliale: string;
  disponibile: boolean;
}

export interface Veicolo {
  id: number;
  targa: string;
  marca: string;
  modello: string;
  descrizione: string | null;
  disponibile: boolean;
  km: number;
  idSegmento: number;
  nomeSegmento: string;
  tariffaGiornaliera: number;
  idFiliale: number;
  nomeFiliale: string;
  cittaFiliale: string;
}

export interface VeicoloRequest {
  targa: string;
  marca: string;
  modello: string;
  descrizione: string | null;
  disponibile: boolean;
  idSegmento: number;
  idFiliale: number;
  km: number;
}

export interface DisponibiliParams {
  dataInizio: LocalDate;
  dataFine: LocalDate;
  idSegmento?: number | null;
  idFiliale?: number | null;
}

// ---------- Filiali & segmenti ----------
export interface Filiale {
  id: number;
  nome: string;
  citta: string;
  indirizzo: string;
  telefono: string | null;
  attiva: boolean;
  numeroVeicoli: number;
}

export interface FilialeRequest {
  nome: string;
  citta: string;
  indirizzo: string;
  telefono: string | null;
  attiva: boolean;
}

export interface Segmento {
  id: number;
  nome: string;
  tariffa: number;
}

export interface SegmentoRequest {
  nome: string;
  tariffa: number;
}

// ---------- Utenti & documenti ----------
export interface Utente {
  id: number;
  codiceFiscale: string | null;
  nome: string;
  cognome: string;
  telefono: string | null;
  email: string;
  dataNascita: LocalDate | null;
  numeroDocumenti: number;
  numeroNoleggi: number;
}

export interface UtenteSummary {
  id: number;
  nome: string;
  cognome: string;
  email: string;
}

/** Campi null/assenti = non modificare. CF e data di nascita sono immodificabili una volta impostati. */
export interface UtenteUpdate {
  telefono?: string | null;
  codiceFiscale?: string | null;
  dataNascita?: LocalDate | null;
}

export interface Documento {
  id: number;
  tipo: TipoDocumento;
  scadenza: LocalDate;
  numero: string;
  scaduto: boolean;
}

export interface DocumentoRequest {
  tipo: TipoDocumento;
  scadenza: LocalDate;
  numero: string;
}

// ---------- Noleggi, pagamenti, fatture ----------
export interface NoleggioSummary {
  id: number;
  dataRitiro: LocalDate;
  dataConsegna: LocalDate;
  importo: number;
  stato: StatoNoleggio;
  descrizioneVeicolo: string;
}

export interface Noleggio {
  id: number;
  dataRitiro: LocalDate;
  nomeSedeRitiro: string;
  dataConsegna: LocalDate;
  nomeSedeConsegna: string;
  importo: number;
  stato: StatoNoleggio;
  idVeicolo: number;
  descrizioneVeicolo: string;
  idUtente: number;
  nomeUtente: string;
  pagamenti: Pagamento[];
}

export interface NoleggioRequest {
  idVeicolo: number;
  idSedeRitiro: number;
  idSedeConsegna: number;
  dataRitiro: LocalDate;
  dataConsegna: LocalDate;
}

export interface Pagamento {
  id: number;
  idNoleggio: number;
  importo: number;
  metodo: MetodoPagamento;
  stato: StatoPagamento;
  /** null se la fattura non è ancora stata generata */
  idFattura: number | null;
}

export interface PagamentoRequest {
  idNoleggio: number;
  metodo: MetodoPagamento;
}

export interface Fattura {
  id: number;
  numero: string;
  descrizione: string | null;
  idPagamento: number;
  importoPagamento: number;
}

// ---------- Errori ----------
/** Corpo degli errori restituiti dal GlobalExceptionHandler del backend. */
export interface ApiErrorBody {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  details: string[];
}
