type PrintColor = "bn" | "color";
type PaperSize = "a4" | "oficio";
type PaymentMethod = "efectivo" | "transferencia" | "mercado_pago";

type OrderSummaryInput = {
  fileName: string;
  pageCount: number;
  copies: number;
  color: PrintColor;
  paperSize: PaperSize;
  doubleSided: boolean;
  binding: boolean;
  paymentMethod: PaymentMethod;
  deliveryPoint: string;
};

type OrderSummary = OrderSummaryInput & {
  totalPrintedSides: number;
  estimatedAmount: number;
  estimatedResponseHours: number;
  depositRequired: boolean;
  depositAmount: number;
  visibleStatus: "pendiente_revision";
};

const PRICE_BY_COLOR: Record<PrintColor, number> = {
  bn: 55,
  color: 130,
};

const PAPER_SURCHARGE: Record<PaperSize, number> = {
  a4: 0,
  oficio: 25,
};

const BINDING_PRICE = 900;
const DEPOSIT_THRESHOLD_SIDES = 200;
const DEPOSIT_RATE = 0.3;

function assertPositiveInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${fieldName} debe ser un entero positivo`);
  }
}

export function buildOrderSummary(input: OrderSummaryInput): OrderSummary {
  if (!input.fileName.trim()) {
    throw new Error("El pedido requiere un archivo asociado");
  }

  if (!input.deliveryPoint.trim()) {
    throw new Error("El pedido requiere un punto de entrega");
  }

  assertPositiveInteger(input.pageCount, "pageCount");
  assertPositiveInteger(input.copies, "copies");

  const printedSidesPerCopy = input.doubleSided
    ? Math.ceil(input.pageCount / 2)
    : input.pageCount;

  const totalPrintedSides = printedSidesPerCopy * input.copies;
  const pricePerSide = PRICE_BY_COLOR[input.color] + PAPER_SURCHARGE[input.paperSize];
  const bindingAmount = input.binding ? BINDING_PRICE : 0;
  const estimatedAmount = totalPrintedSides * pricePerSide + bindingAmount;
  const depositRequired = totalPrintedSides > DEPOSIT_THRESHOLD_SIDES;

  return {
    ...input,
    totalPrintedSides,
    estimatedAmount,
    estimatedResponseHours: depositRequired ? 48 : 24,
    depositRequired,
    depositAmount: depositRequired ? Math.round(estimatedAmount * DEPOSIT_RATE) : 0,
    visibleStatus: "pendiente_revision",
  };
}

export function confirmOrderSummary(summary: OrderSummary) {
  return {
    id: `PED-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: summary.visibleStatus,
    customerCanEdit: true,
    summary,
  };
}
