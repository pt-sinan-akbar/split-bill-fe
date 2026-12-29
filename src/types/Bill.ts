export interface Bill {
  id: string,
  bill_owner_id: number | null,
  name: string,
  raw_image: string | null,
  created_at: string,
  updated_at: string,
  bill_data: BillData,
  bill_item: BillItem[],
  bill_member: BillMember[],
  bill_member_item: BillMemberItem[],
  bill_owner: BillOwner | null,
}

export interface BillData {
  id: number,
  bill_id: string,
  store_name: string,
  discount: number,
  misc: string,
  service: number,
  tax: number,
  rounding?: number, // may be negative, missing until the backend supports it
  // how the receipt counts tax and service, for display only. Missing is false
  service_first?: boolean, // service comes before tax
  compound_charge?: boolean, // the second one is counted from the subtotal plus the first one
  sub_total: number,
  total: number,
  created_at: string,
  updated_at: string,
}

export interface BillItem {
  id?: number,
  bill_id: string,
  name: string,
  discount: number,
  price: number,
  qty: number,
  tax: number,
  service: number,
  subtotal: number,
  created_at?: string,
  updated_at?: string,
  bill_member?: null,
  bill_member_item?: BillMemberItem[], // internal use, for managing member items, not returned from API
}

export interface BillMember {
  id?: number,
  bill_id: string,
  name: string,
  price_owe: number | null,
  created_at?: string,
  updated_at?: string,
  bill_item?: null,
}

export interface BillMemberItem {
  bill_id: string,
  bill_item_id: number,
  bill_member_id: number,
  qty: number | null,
  deleted_at: string | undefined | null,
}

export interface BillOwner {
  id?: number,
  user_id?: number,
  name: string,
  contact: string,
  bank_account: string,
  created_at?: string,
  updated_at?: string,
}
