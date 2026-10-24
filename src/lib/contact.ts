/** Megatron's WhatsApp line, used for RSVPs and custom package requests. */
const WHATSAPP_NUMBER = '2349161086158';

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
