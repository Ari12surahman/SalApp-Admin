import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://hconlmrrerltnmryzdll.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhjb25sbXJyZXJsdG5tcnl6ZGxsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0ODQ4NDIsImV4cCI6MjA5ODA2MDg0Mn0.uZfnUonT1eN06yyLhDWaYXe8qzoNLC2gJ6EPB8pkoGI';
const supabase = createClient(supabaseUrl, supabaseKey, { auth: { autoRefreshToken: false, persistSession: false } });

const DEFAULT_CODE_MERCHANT = process.env.WIJAYAPAY_CODE_MERCHANT || 'WP6aeb77c146ef6';
const DEFAULT_API_KEY = process.env.WIJAYAPAY_API_KEY || '802e6a184e03142089590837a6';
const WIJAYAPAY_API_URL = 'https://gateway.wijayapay.com/api';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Signature',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const action = body.action || 'requestPayment';
    const payload = typeof body.data === 'string' ? JSON.parse(body.data) : (body.data || body);

    const codeMerchant = (payload.codeMerchant && String(payload.codeMerchant).startsWith('WP'))
      ? payload.codeMerchant
      : DEFAULT_CODE_MERCHANT;

    const rawApiKey = String(payload.apiKey || '');
    const apiKey = (rawApiKey.length === 26 && !rawApiKey.includes('xxx') && !rawApiKey.includes('sandbox'))
      ? rawApiKey
      : DEFAULT_API_KEY;

    // --- 1. ACTION: REQUEST PAYMENT (CREATE QRIS / VA) ---
    if (action === 'requestPayment' || action === 'requestDokuPayment' || action === 'requestWijayapayPayment') {
      const rawMethod = String(payload.method || payload.code_payment || 'qris').toUpperCase().trim();
      const amount = Number(payload.amount || payload.total || 0);
      const orderId = payload.orderId || payload.ref_id || `INV-${Date.now()}`;
      const customerName = payload.customerName || payload.buyerName || payload.nama || 'Santri';

      // Map method to WijayaPay payment codes
      let codePayment = 'QRIS';
      if (rawMethod.includes('BCA')) codePayment = 'BCAVA';
      else if (rawMethod.includes('BNI')) codePayment = 'BNIVA';
      else if (rawMethod.includes('BRI')) codePayment = 'BRIVA';
      else if (rawMethod.includes('BSI') || rawMethod.includes('BSM')) codePayment = 'BSIVA';
      else if (rawMethod.includes('MANDIRI')) codePayment = 'MANDIRIVA';
      else if (rawMethod.includes('CIMB')) codePayment = 'CIMBVA';
      else if (rawMethod.includes('PERMATA')) codePayment = 'PERMATAVA';
      else if (rawMethod.includes('DANAMON')) codePayment = 'DANAMONVA';
      else if (rawMethod.includes('MUAMALAT')) codePayment = 'MUAMALATVA';
      else if (rawMethod.includes('MAYBANK')) codePayment = 'MAYBANKVA';
      else if (rawMethod.includes('OCBC')) codePayment = 'OCBCVA';
      else if (rawMethod.includes('NEO')) codePayment = 'BANKNEOVA';
      else if (rawMethod.includes('ALFAMART')) codePayment = 'ALFAMART';
      else if (rawMethod.includes('INDOMARET')) codePayment = 'INDOMARET';
      else if (rawMethod.includes('QRIS') || rawMethod.includes('QR')) codePayment = 'QRIS';

      const signature = crypto.createHash('md5').update(codeMerchant + apiKey + orderId).digest('hex');

      // Callback URL default
      const origin = request.headers.get('origin') || request.headers.get('host') || 'https://salapp.com';
      const cleanOrigin = origin.startsWith('http') ? origin : `https://${origin}`;
      const callbackUrl = payload.callbackUrl || `${cleanOrigin}/api/wijayapay/webhook`;

      // Hitung nominalToSend agar pesantren selalu terima NETT 100% dari amount
      let nominalToSend = amount;
      if (codePayment === 'QRIS') {
        for (let s = amount; s <= amount + 50; s++) {
          const wpGross = s + Math.ceil(s * 0.007 + 300);
          const wpFee = Math.ceil(wpGross * 0.007 + 300);
          const wpNett = wpGross - wpFee;
          if (wpNett >= amount) {
            nominalToSend = s;
            break;
          }
        }
      } else if (codePayment === 'CIMBVA') {
        nominalToSend = amount + 3500;
      } else {
        nominalToSend = amount;
      }

      const createPayload = {
        code_merchant: codeMerchant,
        api_key: apiKey,
        code_payment: codePayment,
        ref_id: orderId,
        customer_name: customerName,
        nominal: nominalToSend,
        callback_url: callbackUrl
      };

      // Simpan ke database PakasirOrders untuk pelacakan (MERGE agar metadata nis/tagihanData tidak tertimpa!)
      try {
        const { data: existingOrder } = await supabase
          .from('PakasirOrders')
          .select('tipe, payload')
          .eq('order_id', orderId)
          .maybeSingle();

        const mergedPayload = {
          ...(existingOrder?.payload || {}),
          ...payload,
          orderId,
          amount,
          codePayment,
        };

        await supabase.from('PakasirOrders').upsert([{
          order_id: orderId,
          tipe: existingOrder?.tipe || payload.tipe || (orderId.startsWith('POS') ? 'POS' : orderId.startsWith('TB') ? 'TOPUP_TABUNGAN' : 'TAGIHAN_PORTAL'),
          status: 'PENDING',
          payload: mergedPayload,
        }], { onConflict: 'order_id' });
      } catch (dbErr) {
        console.warn('Gagal mencatat order ke Supabase:', dbErr);
      }

      // Request ke WijayaPay Gateway dengan timeout 12 detik
      let res;
      let resData = {};
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);

        res = await fetch(`${WIJAYAPAY_API_URL}/transaction/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Signature': signature,
            'User-Agent': 'SalApp-Integration/1.0'
          },
          body: JSON.stringify(createPayload),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        resData = await res.json();
      } catch (fetchErr) {
        if (fetchErr.name === 'AbortError' || String(fetchErr).includes('abort')) {
          return NextResponse.json({
            status: 'error',
            success: false,
            message: `Koneksi ke server ${codePayment} melebihi batas waktu (timeout). Server ${codePayment} sedang sibuk, silakan coba metode lain.`
          }, { status: 400, headers: corsHeaders });
        }
        throw fetchErr;
      }

      if (!res.ok || resData.success === false) {
        return NextResponse.json({
          status: 'error',
          success: false,
          message: resData.message || 'Gagal membuat transaksi di WijayaPay'
        }, { status: 400, headers: corsHeaders });
      }

      const d = resData.data || {};
      const isQRIS = codePayment === 'QRIS';
      const vaNum = d.nomor_pembayaran || d.payment_code || d.kode_pembayaran || d.kode_bayar || d.nomor_va || d.va_number || d.pay_code || d.code || '';
      const qrStr = d.qr_string || '';
      const qrImg = d.qr_image || '';
      const paymentCode = isQRIS ? qrStr : vaNum;

      const totalBayarFinal = Number(d.total_bayar || amount);
      const actualAdminFee = Math.max(0, totalBayarFinal - amount);

      const paymentObj = {
        va_number: vaNum,
        payment_number: paymentCode,
        nomor_pembayaran: vaNum,
        code: paymentCode,
        qr_string: qrStr,
        qr_image: qrImg,
        checkout_url: d.checkout_url || '',
        amount: totalBayarFinal,
        total_amount: totalBayarFinal,
        total_fee: actualAdminFee || Number(d.total_fee || 0),
        total_diterima: Number(d.total_diterima || amount),
        trx_reference: d.trx_reference || '',
        expired: d.expired || '',
        instructions: d.tutorial_pembayaran || '',
        payment_name: d.payment_name || codePayment,
        payment_method: d.payment_method || codePayment
      };

      return NextResponse.json({
        status: 'success',
        success: true,
        type: isQRIS ? 'QRIS' : 'VA',
        orderId: orderId,
        payment: paymentObj,
        data: paymentObj
      }, { headers: corsHeaders });
    }

    // --- 2. ACTION: CHECK STATUS (CEK STATUS PEMBAYARAN) ---
    if (action === 'checkStatus' || action === 'checkDokuStatus' || action === 'checkWijayapayStatus' || action === 'pollPakasirStatus') {
      const orderId = payload.orderId || payload.ref_id || payload.invoice_number;
      if (!orderId) {
        return NextResponse.json({ success: false, message: 'orderId / ref_id required' }, { status: 400, headers: corsHeaders });
      }

      // Cek dulu di database lokal jika sudah lunas
      try {
        const { data: dbOrder } = await supabase.from('PakasirOrders').select('*').eq('order_id', orderId).maybeSingle();
        if (dbOrder && (dbOrder.status === 'SUCCESS' || dbOrder.status === 'PAID' || dbOrder.status === 'COMPLETED')) {
          return NextResponse.json({
            status: 'SUCCESS',
            isPaid: true,
            success: true,
            orderId: orderId
          }, { headers: corsHeaders });
        }
      } catch (e) {}

      // Query live status ke WijayaPay
      const res = await fetch(`${WIJAYAPAY_API_URL}/get-status?code_merchant=${encodeURIComponent(codeMerchant)}&api_key=${encodeURIComponent(apiKey)}&ref_id=${encodeURIComponent(orderId)}`, {
        headers: { 'User-Agent': 'SalApp-Integration/1.0' }
      });

      const resData = await res.json();
      const rawObj = resData?.data || resData || {};
      const statusStr = String(
        rawObj?.status_pembayaran ||
        rawObj?.status ||
        resData?.status_pembayaran ||
        resData?.status ||
        ''
      ).toLowerCase();
      const isPaid = ['paid', 'success', 'settlement', 'berhasil', 'completed'].includes(statusStr);

      if (isPaid) {
        try {
          const origin = request.headers.get('origin') || request.headers.get('host') || 'https://salapp-bendahara.web.id';
          const cleanOrigin = origin.startsWith('http') ? origin : `https://${origin}`;
          await fetch(`${cleanOrigin}/api/wijayapay/webhook`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ref_id: orderId,
              status: 'paid',
              total_dibayar: rawObj?.total_dibayar || rawObj?.total_bayar || rawObj?.nominal || payload.amount || 0,
              payment_name: rawObj?.payment_name || rawObj?.payment_method || 'WijayaPay',
              trx_reference: rawObj?.trx_reference || '',
            }),
          });
        } catch (whErr) {
          console.warn('Fallback trigger webhook dari checkStatus gagal:', whErr);
        }
      }

      return NextResponse.json({
        status: isPaid ? 'SUCCESS' : (statusStr.toUpperCase() || 'PENDING'),
        isPaid: isPaid,
        success: true,
        orderId: orderId,
        rawStatus: statusStr,
        data: resData?.data || null
      }, { headers: corsHeaders });
    }

    // --- 3. ACTION: GET ACTIVE PAYMENT CHANNELS ---
    if (action === 'getPaymentChannels') {
      const res = await fetch(`https://wijayapay.com/api/get-payment?code_merchant=${encodeURIComponent(codeMerchant)}&api_key=${encodeURIComponent(apiKey)}`, {
        headers: { 'User-Agent': 'SalApp-Integration/1.0' }
      });
      const data = await res.json();
      return NextResponse.json(data, { headers: corsHeaders });
    }

    return NextResponse.json({ success: false, message: 'Action tidak dikenal' }, { status: 400, headers: corsHeaders });

  } catch (err) {
    console.error('Error in /api/wijayapay:', err);
    return NextResponse.json({
      status: 'error',
      success: false,
      message: err.message || 'Internal Server Error'
    }, { status: 500, headers: corsHeaders });
  }
}
