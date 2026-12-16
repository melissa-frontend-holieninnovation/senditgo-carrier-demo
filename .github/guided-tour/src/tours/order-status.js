// Tour: Order Status, finding an Order and what each lifecycle allows (11 Dec 2026).
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins at the top of insight.js.
// Order Status stays in English when the demo is in Traditional Chinese, so the Chinese prompts name each control by
// its English label on screen, in bold, with the Chinese meaning beside it.
//
// Four fixtures, one per lifecycle, so the tour never teaches an action an Order cannot take:
//   S0170024  Awaiting Pickup on Run Sheet 48214: Delay Delivery, Report Exception, an inline Edit Order and a direct
//             link to its stop on the Run Sheet.
//   S0170017  Delivered and signed: its proof of delivery; nothing to edit, while Report Exception keeps its own rules.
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
          text: "The search accepts order and invoice numbers. The stage filters narrow the list.",
          textZh: "可以用訂單編號或發票號碼查詢。上方的篩選條件可依配送階段縮小範圍。",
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
          text: "Open **S0170024**. This order also has a Report Exception action in the list.",
          textZh: "開啟訂單 **S0170024**。這筆訂單在清單裡也有 Report Exception（回報異常）操作。",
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
          text: '**Delay Delivery** sends the order back to Unallocated Orders with or without a date. **Report Exception** records missing, damaged or incorrect items.',
          textZh: '**Delay Delivery**（延後配送）會將訂單退回未分配清單，可以選擇日期或留空。**Report Exception**（回報異常）回報這筆訂單的品項損壞、遺失或錯誤。',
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
          text: "This order is awaiting pickup, so there is no proof of delivery yet.",
          textZh: "這筆訂單還在等待取件，目前沒有簽收證明。",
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
          text: "The recipient, phone number and delivery address can be edited here. After departure, available changes depend on the order’s status.",
          textZh: "這裡可以修改收件人、電話和配送地址。司機出車後，仍可修改的資料取決於訂單狀態。",
        },
        {
          target: { testid: 'order-edit-items-', match: 'prefix' },
          label: 'Order items',
          labelZh: '訂單品項',
          kind: 'callout',
          side: 'left',
          text: "Before pickup, existing item quantities can be adjusted and items removed. New items cannot be added here.",
          textZh: "取件前可調整既有品項的數量或移除品項。這裡不能新增品項。",
          optional: true,
        },
        {
          target: 'os-edit-actions',
          label: 'Save Changes',
          labelZh: 'Save Changes（儲存變更）',
          kind: 'callout',
          side: 'top',
          text: "**Save Changes** applies edits. In this exercise we will use **Cancel** to keep the original details.",
          textZh: "**Save Changes**（儲存變更）會套用修改。這次練習會用 **Cancel**（取消）保留原本的資料。",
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
          text: "Select the highlighted item. **Remaining** is the maximum quantity still available to report.",
          textZh: "點選標示的品項。**Remaining**（剩餘數量）是還能回報的數量上限。",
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
          text: "The options are **Missing**, **Damaged** and **Wrong Delivery**. You can adjust the quantity and add a comment, or choose Next to skip.",
          textZh: "可選擇 **Missing**（缺件）、**Damaged**（損壞）或 **Wrong Delivery**（送錯包裹）。核對數量並填寫備註，或按「下一步」略過。",
        },
        {
          target: 're-photos',
          label: 'Evidence Photos',
          labelZh: 'Evidence Photos（佐證照片）',
          kind: 'callout',
          side: 'left',
          text: "A report can include up to five optional photos.",
          textZh: "每份回報最多可附五張照片，也可以不附。",
          optional: true,
        },
        {
          target: 're-add',
          label: 'Add to List',
          labelZh: 'Add to List（加入清單）',
          kind: 'callout',
          side: 'top',
          text: "A comment is required for **Add to List**. This adds a draft entry without submitting the report.",
          textZh: "填寫備註後才能使用 **Add to List**（加入清單）。加入清單只會新增草稿，並不會送出回報。",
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
          target: row('S0170017'),
          label: 'S0170017',
          labelZh: '訂單 S0170017',
          kind: 'hotspot',
          side: 'right',
          text: 'Open delivered order **S0170017**.',
          textZh: '開啟已送達的訂單**S0170017**。',
        },
      ],
    },
    {
      ...order('S0170017'),
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-pod',
          label: 'Proof of delivery',
          labelZh: '簽收證明',
          kind: 'callout',
          side: 'left',
          text: "Proof of delivery shows who signed, when and where. The signature and delivery photos can be enlarged.",
          textZh: "簽收證明列出簽收人、時間和地點。簽名和配送照片可放大檢視。",
        },
        {
          target: 'os-read-only',
          label: 'Read only',
          labelZh: '唯讀',
          kind: 'callout',
          side: 'left',
          text: "Delivery details are read-only once this order is delivered.",
          textZh: "這筆訂單已送達，配送資料只能查看，不能編輯。",
        },
        {
          target: 'os-quick-report',
          label: 'Report Exception',
          labelZh: 'Report Exception（回報異常）',
          kind: 'callout',
          side: 'left',
          text: "**Report Exception** is still available for items with a quantity left to report.",
          textZh: "還有可回報數量的品項仍可使用 **Report Exception**（回報異常）。",
          optional: true,
        },
      ],
    },
    {
      ...order('S0170017'),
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
      ...order('S0170017'),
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
      ...order('S0170017'),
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
          text: "**Set Delivery Date** sets the earliest day for scheduling. It does not assign a driver.",
          textZh: "**Set Delivery Date**（設定配送日期）只設定最早可排程日期，不會指派司機。",
        },
        {
          target: 'os-edit-order',
          label: 'Edit Order',
          labelZh: 'Edit Order（編輯訂單）',
          kind: 'callout',
          side: 'left',
          text: "This unallocated order can still be edited. A later sync before assignment may replace the details.",
          textZh: "這筆未分配訂單仍可編輯。指派前若再次同步，可能會覆蓋已修改的資料。",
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
