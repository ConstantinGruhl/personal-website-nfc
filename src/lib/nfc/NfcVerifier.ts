export type NfcVerification = {
  tagIdentifier: string;
  counter: number;
  mode: "mock" | "ntag424";
};

export type NfcVerificationInput = Record<string, string | undefined>;

export interface NfcVerifier {
  readonly mode: "mock" | "ntag424";
  verify(input: NfcVerificationInput): Promise<NfcVerification | null>;
}
