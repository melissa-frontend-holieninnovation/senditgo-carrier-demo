// Tour: Order Status, finding an Order and what each lifecycle allows (11 Dec 2026).
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins at the top of insight.js.
// Order Status stays in English when the demo is in Traditional Chinese, so the Chinese prompts name each control by
// its English label on screen, in bold, with the Chinese meaning beside it.
//
// Three fixtures, one per lifecycle, so the tour never teaches an action an Order cannot take:
//   S0170024  Awaiting Pickup on Run Sheet 48214: Delay Delivery, Report Exception and an inline Edit Order.
//   S0170005  Delivered and signed: its proof of delivery, read only.
//   S0170101  Unallocated: Set Delivery Date (the earliest day it can be scheduled; nothing is assigned).
// Each Order is reached by its stage chip and its own row. The tour opens Edit Order and leaves through Cancel; it
// never saves, reports, delays or sets a date.

const LIST = '/run-management/order-status';
const list = { route: LIST, page: 'Order Status', pageZh: 'Order Status（訂單狀態）' };
const order = (id) => ({ route: `${LIST}/${id}`, page: `Order ${id}`, pageZh: `訂單 ${id}` });
// The Order number in its row is a button: pressing it opens the Order.
const row = (id) => `os-row-${id}`;

export const orderStatus = {
  id: 'order-status',
  title: 'Order Status: find an order and act on it',
  titleZh: '訂單狀態：尋找訂單並處理',
  locales: ['en', 'zh-TW'],
  back: true,
  minWidth: 1024,
  steps: [
    {
      ...list,
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-search',
          label: 'Search Order or invoice',
          labelZh: 'Search Order or invoice（搜尋訂單或發票）',
          kind: 'callout',
          text: 'Find any order by its number or invoice. The stages above narrow the list.',
          textZh: '用訂單編號或發票號碼尋找任何訂單。上方的階段可縮小清單範圍。',
        },
      ],
    },
    {
      ...list,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="os-stage-pickup"][aria-pressed="true"]',
      prompts: [
        {
          target: 'os-stage-pickup',
          label: 'Awaiting Pickup',
          labelZh: 'Awaiting Pickup（待取件）',
          kind: 'hotspot',
          text: 'Pick **Awaiting Pickup**: orders on a run sheet that the driver has not collected yet.',
          textZh: '點選**Awaiting Pickup**（待取件）：已排入運送計劃、司機尚未取件的訂單。',
        },
      ],
    },
    {
      ...list,
      advanceOn: 'click',
      prompts: [
        {
          target: row('S0170024'),
          label: 'S0170024',
          labelZh: '訂單 S0170024',
          kind: 'hotspot',
          side: 'right',
          text: 'Open order **S0170024**. Its row also carries its own actions, Report Exception among them.',
          textZh: '開啟訂單**S0170024**。這一列也有它自己的操作，包括 Report Exception（回報異常）。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-quick-actions',
          label: 'Order actions',
          labelZh: '訂單操作',
          kind: 'callout',
          side: 'left',
          text: '**Delay Delivery** moves this delivery to a later date. **Report Exception** reports a damaged, missing or wrong item for this order.',
          textZh: '**Delay Delivery**（延後配送）把這筆配送移到較晚的日期。**Report Exception**（回報異常）回報這筆訂單的品項損壞、遺失或錯誤。',
        },
        {
          target: 'os-pod',
          label: 'Proof of delivery',
          labelZh: '簽收證明',
          kind: 'callout',
          side: 'left',
          text: 'Proof of delivery shows here once the order is delivered. Until then it says it is not delivered yet.',
          textZh: '訂單送達後，簽收證明會顯示在這裡。送達前會說明尚未配送。',
          optional: true,
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="order-delivery-details"][data-editing="true"]',
      prompts: [
        {
          target: 'os-edit-order',
          label: 'Edit Order',
          labelZh: 'Edit Order（編輯訂單）',
          kind: 'hotspot',
          side: 'left',
          text: 'Click **Edit Order**. The delivery details and item quantities open here, in place.',
          textZh: '點選**Edit Order**（編輯訂單），配送資料與品項數量會直接在這裡開啟編輯。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'next',
      prompts: [
        {
          target: 'order-edit-delivery-fields',
          label: 'Delivery to',
          labelZh: '配送資料',
          kind: 'callout',
          side: 'left',
          text: 'Change the recipient, phone or delivery address. Nothing is written back to the ERP.',
          textZh: '可修改收件人、電話或配送地址。不會回寫 ERP。',
        },
        {
          target: { testid: 'order-edit-items-', match: 'prefix' },
          label: 'Order items',
          labelZh: '訂單品項',
          kind: 'callout',
          side: 'left',
          text: 'Before pickup, change the quantity of an existing item or take it off. No new SKU is added.',
          textZh: '取件前可修改既有品項的數量或移除品項，不會新增 SKU。',
          optional: true,
        },
        {
          target: 'os-edit-actions',
          label: 'Save Changes',
          labelZh: 'Save Changes（儲存變更）',
          kind: 'callout',
          side: 'top',
          text: '**Save Changes** checks and saves; the order is read back. **Cancel** keeps it as it was.',
          textZh: '**Save Changes**（儲存變更）會檢查並儲存，並重新讀取訂單。**Cancel**（取消）則維持原樣。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      prompts: [
        {
          target: 'os-edit-cancel',
          label: 'Cancel',
          labelZh: 'Cancel（取消）',
          kind: 'hotspot',
          side: 'top',
          text: 'Click **Cancel**: nothing is saved in this tour.',
          textZh: '點選**Cancel**（取消）：本導覽不會儲存任何內容。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      prompts: [
        {
          target: 'os-clear-all',
          label: 'Clear Filters',
          labelZh: 'Clear Filters（清除篩選）',
          kind: 'hotspot',
          text: 'Click **Clear Filters** to see every stage again.',
          textZh: '點選**Clear Filters**（清除篩選），再次顯示所有階段。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="os-stage-delivered"][aria-pressed="true"]',
      prompts: [
        {
          target: 'os-stage-delivered',
          label: 'Delivered',
          labelZh: 'Delivered（已送達）',
          kind: 'hotspot',
          text: 'Pick **Delivered**.',
          textZh: '點選**Delivered**（已送達）。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      prompts: [
        {
          target: row('S0170005'),
          label: 'S0170005',
          labelZh: '訂單 S0170005',
          kind: 'hotspot',
          side: 'right',
          text: 'Open delivered order **S0170005**.',
          textZh: '開啟已送達的訂單**S0170005**。',
        },
      ],
    },
    {
      ...order('S0170005'),
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-pod',
          label: 'Proof of delivery',
          labelZh: '簽收證明',
          kind: 'callout',
          side: 'left',
          text: 'The proof of delivery as recorded: who signed, when and where. A photo that was recorded but cannot be viewed is said as such, never shown as missing.',
          textZh: '依紀錄顯示簽收證明：簽收人、時間與地點。已記錄但無法檢視的照片會照實說明，不會當成缺少證明。',
        },
        {
          target: 'os-read-only',
          label: 'Read only',
          labelZh: '唯讀',
          kind: 'callout',
          side: 'left',
          text: 'A signed or completed order is read only: there is no Edit Order. **View POD** opens this proof straight from the list.',
          textZh: '已簽收或已完成的訂單為唯讀，沒有 Edit Order。**View POD**（查看簽收證明）可從清單直接開啟這份證明。',
        },
      ],
    },
    {
      ...order('S0170005'),
      advanceOn: 'click',
      prompts: [
        {
          target: 'os-clear-all',
          label: 'Clear Filters',
          labelZh: 'Clear Filters（清除篩選）',
          kind: 'hotspot',
          text: 'Click **Clear Filters** again.',
          textZh: '再次點選**Clear Filters**（清除篩選）。',
        },
      ],
    },
    {
      ...order('S0170005'),
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="os-stage-schedule"][aria-pressed="true"]',
      prompts: [
        {
          target: 'os-stage-schedule',
          label: 'Unallocated',
          labelZh: 'Unallocated（未分配）',
          kind: 'hotspot',
          text: 'Pick **Unallocated**: orders on no run sheet yet.',
          textZh: '點選**Unallocated**（未分配）：尚未排入運送計劃的訂單。',
        },
      ],
    },
    {
      ...order('S0170005'),
      advanceOn: 'click',
      prompts: [
        {
          target: row('S0170101'),
          label: 'S0170101',
          labelZh: '訂單 S0170101',
          kind: 'hotspot',
          side: 'right',
          text: 'Open unallocated order **S0170101**.',
          textZh: '開啟未分配的訂單**S0170101**。',
        },
      ],
    },
    {
      ...order('S0170101'),
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-quick-actions',
          label: 'Set Delivery Date',
          labelZh: 'Set Delivery Date（設定配送日期）',
          kind: 'callout',
          side: 'left',
          text: '**Set Delivery Date** sets the earliest day this order can be scheduled. It assigns no driver and promises no delivery day.',
          textZh: '**Set Delivery Date**（設定配送日期）設定這筆訂單最早可排程的日期，不會指派司機，也不保證配送日。',
        },
        {
          target: 'os-edit-order',
          label: 'Edit Order',
          labelZh: 'Edit Order（編輯訂單）',
          kind: 'callout',
          side: 'left',
          text: 'An unallocated order can be edited too; a later ERP sync may replace its details before assignment.',
          textZh: '未分配的訂單也能編輯；指派前，之後的 ERP 同步可能覆蓋這些資料。',
          optional: true,
        },
      ],
    },
  ],
  end: {
    title: "That's Order Status",
    titleZh: '訂單狀態導覽結束',
    text: 'Find any order, read its proof of delivery and act on it as its stage allows.',
    textZh: '可尋找任何訂單、查看簽收證明，並依訂單階段進行操作。',
  },
};
