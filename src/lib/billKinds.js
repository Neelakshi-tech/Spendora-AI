export const BILL_KINDS = [['hostel', 'Hostel fees'], ['rent', 'Rent'], ['mess', 'Mess fees'], ['recharge', 'Mobile recharge'], ['internet', 'Internet'], ['subscription', 'Subscription'], ['electricity', 'Electricity'], ['other', 'Other']];
const CATEGORY_FOR = { hostel: 'Hostel', rent: 'Hostel', mess: 'Food', recharge: 'Bills', internet: 'Bills', electricity: 'Bills', subscription: 'Subscriptions', other: 'Other' };
/** Which expense category a bill of this kind belongs to. */
export const categoryNameForKind = (kind) => CATEGORY_FOR[kind] || 'Other';
