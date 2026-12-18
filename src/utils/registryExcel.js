import * as XLSX from 'xlsx';

function toVnd(value) {
  if (typeof value === 'string') {
    const text = value.replace(/\s/g, '').replace(/(vn[đd]|đ|₫)$/i, '');
    if (!/^[+-]?\d+([.,]\d{3})*([.,]\d{1,2})?$/.test(text)) return 0;
    value = Number(text.replace(/[.,](?=\d{3}(?:[.,]|$))/g, '').replace(',', '.'));
  }
  return Number.isFinite(value) ? Math.round(value) : 0;
}

function appendSheet(wb, name, rows, widths) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = widths.map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, sheet, name);
}

export function exportRegistryToExcel({
  gifts = [],
  cashEntries = [],
  bankAccount = null,
  weddingTitle = '',
  language = 'vi',
  filename,
} = {}) {
  const en = language === 'en';
  const wb = XLSX.utils.book_new();
  if (weddingTitle) wb.Props = { Title: weddingTitle };

  // Prefer individual payments over registry totals to avoid counting gifts twice.
  const entries = cashEntries.length ? cashEntries : gifts.filter((gift) =>
    gift.amount != null || gift.guestName || gift.sender_name || gift.donor_name ||
    gift.giver_name || gift.wish || gift.message || gift.note
  );
  const ledger = [en
    ? ['No.', 'Guest name', 'Amount (VND)', 'Wish / Note', 'Item / Fund', 'Thank-you status', 'Recorded on']
    : ['STT', 'Tên khách mời', 'Số tiền (VNĐ)', 'Lời chúc / Ghi chú', 'Hạng mục / Quỹ', 'Trạng thái cảm ơn', 'Ngày ghi nhận']
  ];
  let totalAmount = 0;
  entries.forEach((entry, index) => {
    const amount = toVnd(entry.amount);
    totalAmount += amount;
    ledger.push([
      index + 1,
      entry.guestName || entry.sender_name || entry.donor_name || entry.giver_name || '',
      amount,
      entry.note || entry.message || entry.wish || '',
      entry.title || entry.category || '',
      entry.thanked ? (en ? 'Thanked' : 'Đã cảm ơn') : (en ? 'Not thanked' : 'Chưa cảm ơn'),
      entry.createdAt || entry.created_at || '',
    ]);
  });
  ledger.push(['', en ? 'Total' : 'Tổng cộng', totalAmount]);
  appendSheet(wb, en ? 'Gift Ledger' : 'Sổ vàng tiền mừng', ledger, [7, 28, 20, 48, 28, 22, 28]);

  const registry = [en
    ? ['Gift item', 'Category', 'Target (VND)', 'Received (VND)', 'Status']
    : ['Tên mục quà', 'Phân loại', 'Mục tiêu (VNĐ)', 'Đã nhận (VNĐ)', 'Trạng thái']
  ];
  for (const gift of gifts) {
    registry.push([
      gift.title || gift.name || gift.giver_name || '',
      gift.category || gift.type || '',
      toVnd(gift.targetAmount ?? gift.target_amount ?? gift.target ?? gift.goal),
      toVnd(gift.receivedAmount ?? gift.received_amount ?? gift.received ?? gift.amount),
      gift.status || '',
    ]);
  }
  if (bankAccount) {
    const bank = bankAccount;
    registry.push(
      [], ['VietQR'],
      [en ? 'Bank' : 'Ngân hàng', bank.bankName || bank.bank_name || bank.bankCode || bank.bank_code || bank.bank || ''],
      [en ? 'Account number' : 'Số tài khoản', String(bank.accountNumber ?? bank.account_number ?? '')],
      [en ? 'Account holder' : 'Chủ tài khoản', bank.accountName || bank.account_name || bank.accountHolder || ''],
    );
  }
  appendSheet(wb, en ? 'Registry & VietQR' : 'Danh mục quà & VietQR', registry, [32, 32, 20, 20, 22]);

  const resolvedFilename = filename || (en ? 'gift-ledger.xlsx' : 'so-vang-tien-mung.xlsx');
  XLSX.writeFile(wb, resolvedFilename);
  return { filename: resolvedFilename, totalRows: entries.length, totalAmount };
}
