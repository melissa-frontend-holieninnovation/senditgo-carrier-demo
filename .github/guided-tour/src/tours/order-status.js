// Tour: Order Status, finding an Order and what each lifecycle allows (11 Dec 2026).
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins at the top of insight.js.
// Order Status stays in English when the demo is in Traditional Chinese, so the Chinese prompts name each control by
// its English label on screen, in bold, with the Chinese meaning beside it.
//
// Four fixtures, one per lifecycle, so the tour never teaches an action an Order cannot take:
//   S0170024  Awaiting Pickup on Run Sheet 48214: Delay Delivery, Report Exception, an inline Edit Order and a direct
//             link to its stop on the Run Sheet.
//   S0170005  Delivered and signed: its proof of delivery; nothing to edit, while Report Exception keeps its own rules.
//   S0170044  Completed with an exception: the recorded report, read only, and nothing left to report.
//   S0170101  Unallocated: Set Delivery Date (the earliest day it can be scheduled; nothing is assigned).
// Each Order is reached by its stage chip and its own row. The tour opens Edit Order and leaves through Cancel, and opens
// Report Exception, picks a SKU and leaves through Close (the original Fleet form: worklist, type, quantity, photos,
// comment, Add to List, Confirm Submit). It never saves, reports, delays or sets a date.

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
          text: '**Delay Delivery** returns the order to Unallocated Orders for a later day. **Report Exception** records missing, damaged or incorrect items.',
          textZh: '**Delay Delivery**（延後配送）會將訂單退回未分配清單，等待日後排程。**Report Exception**（回報異常）回報這筆訂單的品項損壞、遺失或錯誤。',
        },
        {
          target: 'os-open-runsheet',
          label: 'Run Sheet',
          labelZh: '運送計劃',
          kind: 'callout',
          side: 'left',
          text: 'This link opens the order’s own stop on its run sheet, to see the route and the stop.',
          textZh: '這個連結會直接開啟這筆訂單在運送計劃上的站點，查看路線與站點。',
          optional: true,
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
      skipWhen: 're-worklist',
      prompts: [
        {
          target: 'os-quick-report',
          label: 'Report Exception',
          labelZh: 'Report Exception（回報異常）',
          kind: 'hotspot',
          side: 'left',
          text: 'Click **Report Exception**. It opens the reporting form for this order.',
          textZh: '點選**Report Exception**（回報異常），開啟這筆訂單的回報表單。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      skipWhen: 're-form',
      prompts: [
        {
          target: { testid: 're-sku-', match: 'prefix' },
          label: 'Ordered items',
          labelZh: 'Ordered items（訂單項目）',
          kind: 'hotspot',
          side: 'right',
          text: 'Each item shows what is **Remaining** to report. Pick one to add an exception for it.',
          textZh: '每個品項都顯示還能回報的數量（**Remaining**，剩餘數量）。點選一項，為它新增異常。',
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'next',
      // Adding an item replaces the editor with a staged entry, not a receipt.
      skipWhen: 'css:[data-testid="re-dialog"]:not(:has([data-testid="re-form"])) [data-testid="re-entry-0"]',
      prompts: [
        {
          target: 're-type',
          label: 'Select Report Type',
          labelZh: 'Select Report Type（選擇回報類型）',
          kind: 'callout',
          side: 'left',
          text: 'Choose **Missing**, **Damaged** or **Wrong Delivery**, then the affected quantity, up to what is available. Wrong Delivery also asks which package turned up.',
          textZh: '選擇**Missing**（遺失）、**Damaged**（損壞）或**Wrong Delivery**（送錯包裹），再填影響數量，上限為可回報數量。送錯包裹還要選出實際送達的包裹。',
        },
        {
          target: 're-photos',
          label: 'Evidence Photos',
          labelZh: 'Evidence Photos（佐證照片）',
          kind: 'callout',
          side: 'left',
          text: 'Photos are optional, up to five. A comment is required, up to 500 characters.',
          textZh: '照片可不附，最多五張。備註必填，最多 500 字。',
          optional: true,
        },
        {
          target: 're-add',
          label: 'Add to List',
          labelZh: 'Add to List（加入清單）',
          kind: 'callout',
          side: 'top',
          text: '**Add to List** stages the entry. Add several, edit or remove them, then **Confirm Submit** asks you to check before anything is recorded.',
          textZh: '**Add to List**（加入清單）會先暫存這筆。可加入多筆、編輯或移除，再按**Confirm Submit**（確認送出），確認後才會記錄。',
          optional: true,
        },
      ],
    },
    {
      ...order('S0170024'),
      advanceOn: 'click',
      prompts: [
        {
          target: 're-close',
          label: 'Close',
          labelZh: 'Close（關閉）',
          kind: 'hotspot',
          side: 'top',
          text: 'Click **Close** to discard unsubmitted entries. Nothing is reported in this tour.',
          textZh: '點選 **Close**（關閉）捨棄未送出的項目。本導覽不會送出異常回報。',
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
          text: 'A signed or completed order cannot be edited: there is no Edit Order. **View POD** opens this proof straight from the list.',
          textZh: '已簽收或已完成的訂單不能編輯，沒有 Edit Order。**View POD**（查看簽收證明）可從清單直接開啟這份證明。',
        },
        {
          target: 'os-quick-report',
          label: 'Report Exception',
          labelZh: 'Report Exception（回報異常）',
          kind: 'callout',
          side: 'left',
          text: '**Report Exception** stays: a customer often finds a damaged or missing item after delivery. Damaged items on a run still on the road go back to the warehouse.',
          textZh: '**Report Exception**（回報異常）仍可使用：客戶常在送達後才發現品項損壞或遺失。運送中的運送計劃上的損壞品項會送回倉庫。',
          optional: true,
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
      skipWhen: 'css:[data-testid="os-stage-exception"][aria-pressed="true"]',
      prompts: [
        {
          target: 'os-stage-exception',
          label: 'Exception',
          labelZh: 'Exception（異常）',
          kind: 'hotspot',
          text: 'Pick **Exception**: orders completed with a reported exception.',
          textZh: '點選**Exception**（異常）：已完成但有回報異常的訂單。',
        },
      ],
    },
    {
      ...order('S0170005'),
      advanceOn: 'click',
      prompts: [
        {
          target: row('S0170044'),
          label: 'S0170044',
          labelZh: '訂單 S0170044',
          kind: 'hotspot',
          side: 'right',
          text: 'Open order **S0170044**.',
          textZh: '開啟訂單**S0170044**。',
        },
      ],
    },
    {
      ...order('S0170044'),
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-exceptions',
          label: 'Exception reports',
          labelZh: '異常回報紀錄',
          kind: 'callout',
          side: 'left',
          text: 'The recorded report: type, item, quantity, comment and who reported it. It is read only; Run Sheets and Order Management show the same record.',
          textZh: '已記錄的回報：類型、品項、數量、備註與回報人。紀錄為唯讀，運送計劃與訂單管理顯示同一筆紀錄。',
        },
        {
          target: 'os-quick-actions',
          label: 'Order actions',
          labelZh: '訂單操作',
          kind: 'callout',
          side: 'left',
          text: 'Every item is already reported, so **Report Exception** is not offered again.',
          textZh: '所有品項都已回報，因此不會再提供**Report Exception**（回報異常）。',
          optional: true,
        },
      ],
    },
    {
      ...order('S0170044'),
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
      ...order('S0170044'),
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
      ...order('S0170044'),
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
          text: '**Set Delivery Date** sets the earliest day this order can be scheduled; it assigns no driver. **Delay Delivery** is for an order already on a run sheet.',
          textZh: '**Set Delivery Date**（設定配送日期）設定這筆訂單最早可排程的日期，不會指派司機。**Delay Delivery**（延後配送）則用於已排入運送計劃的訂單。',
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
    text: 'Find any order, read its proof of delivery, edit it or report an exception as its stage allows.',
    textZh: '可尋找任何訂單、查看簽收證明，並依訂單階段編輯或回報異常。',
  },
};
