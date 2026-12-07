import {
  LogIn,
  Keyboard,
  ScanBarcode,
  Search,
  Percent,
  CreditCard,
  Receipt,
  Undo2,
  Users,
  Package,
  Barcode,
  LifeBuoy,
  ShieldCheck,
  PackagePlus,
  Truck,
  ClipboardList,
  Tags,
  BarChart3,
  ShoppingCart,
  Wallet,
  UserCog,
  History,
  Settings,
  Sparkles,
  FilePen,
} from 'lucide-react';
import { ROLES } from '@shared/constants.js';
import { PERMISSIONS as P } from '@shared/permissions.js';

/**
 * The in-app user guide (Help → User guide), in English and Sinhala.
 *
 * Each section says who sees it: ALL (cashiers and admins) or ADMIN only, and
 * optionally the permission it is about. Staff see a section when their role has
 * that permission, so nobody is told about screens they cannot open. Button and screen
 * names stay in English in the Sinhala text, because the screens are in English.
 *
 * Text may use **bold** for button and screen names. Block types:
 *   steps  – numbered steps          list  – bullet points
 *   table  – head + rows             keys  – keyboard shortcuts
 *   tip / note / warning – a coloured box
 */

const t = (en, si) => ({ en, si });
const ALL = [ROLES.ADMIN, ROLES.CASHIER];
const ADMIN = [ROLES.ADMIN];

export const GUIDE_GROUPS = [
  { id: 'start', title: t('Getting started', 'ආරම්භය') },
  { id: 'selling', title: t('Selling', 'විකිණීම') },
  { id: 'after', title: t('After the sale', 'විකිණීමෙන් පසු') },
  { id: 'items', title: t('Items', 'භාණ්ඩ') },
  { id: 'admin', title: t('Admin', 'පරිපාලක') },
  { id: 'help', title: t('Help', 'උදව්') },
];

export const GUIDE_SECTIONS = [
  /* ------------------------------------------------------------ Start --- */
  {
    id: 'sign-in',
    group: 'start',
    roles: ALL,
    icon: LogIn,
    title: t('Signing in and your screen', 'ඇතුල් වීම සහ ඔබේ තිරය'),
    intro: t(
      'Every staff member has their own user name and password. Everything you do is saved under your name.',
      'සෑම සේවකයෙකුටම තමන්ගේම පරිශීලක නාමයක් සහ මුරපදයක් ඇත. ඔබ කරන සෑම දෙයක්ම ඔබගේ නමින් සටහන් වේ.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Type your **user name** and **password**, then click **Sign in**.',
            'ඔබගේ **user name** සහ **password** ඇතුළත් කර **Sign in** ඔබන්න.',
          ),
          t(
            'The first time, you are asked to choose your own new password. Use one that only you know.',
            'පළමු වතාවේදී ඔබටම නව මුරපදයක් තෝරා ගන්නා ලෙස අසනු ඇත. ඔබ පමණක් දන්නා මුරපදයක් භාවිතා කරන්න.',
          ),
          t(
            'The menu on the left shows the screens you can use. The **Dashboard** shows your sales today.',
            'වම් පස ඇති මෙනුවේ ඔබට භාවිතා කළ හැකි තිර පෙන්වයි. **Dashboard** හි ඔබගේ අද දින විකුණුම් පෙන්වයි.',
          ),
          t(
            'Click your name at the top right to change your password, switch light or dark mode, or **Sign out**.',
            'මුරපදය වෙනස් කිරීමට, ආලෝක/අඳුරු තේමාව මාරු කිරීමට හෝ **Sign out** වීමට ඉහළ දකුණේ ඇති ඔබගේ නම ක්ලික් කරන්න.',
          ),
        ],
      },
      {
        type: 'warning',
        text: t(
          'After 5 wrong passwords the account is locked for 5 minutes. If you forget your password, ask an admin to reset it.',
          'වැරදි මුරපද 5ක් ඇතුළත් කළහොත් ගිණුම විනාඩි 5කට අගුළු වැටේ. මුරපදය අමතක වුවහොත් එය නැවත සැකසීමට පරිපාලකගෙන් ඉල්ලන්න.',
        ),
      },
      {
        type: 'tip',
        text: t(
          'Always sign out when you leave the counter, so nobody can make a sale under your name.',
          'කවුන්ටරයෙන් ඉවත් වන විට සැමවිටම Sign out වන්න. එවිට වෙනත් කෙනෙකුට ඔබගේ නමින් විකිණීමක් කළ නොහැක.',
        ),
      },
    ],
  },
  {
    id: 'shortcuts',
    group: 'start',
    roles: ALL,
    icon: Keyboard,
    title: t('Keyboard shortcuts', 'යතුරුපුවරු කෙටිමං'),
    intro: t('These keys make the counter faster.', 'මෙම යතුරු මගින් කවුන්ටරයේ වැඩ ඉක්මන් වේ.'),
    blocks: [
      {
        type: 'keys',
        items: [
          { key: 'F1', text: t('New sale, from any screen', 'ඕනෑම තිරයක සිට නව විකිණීමක්') },
          { key: 'F2', text: t('Jump to the search / scan box', 'සෙවුම් / ස්කෑන් කොටුවට යන්න') },
          { key: 'F9', text: t('Charge (open the payment window)', 'ගෙවීම් කවුළුව විවෘත කරන්න (Charge)') },
          { key: 'Enter', text: t('Confirm payment, then start the next sale', 'ගෙවීම තහවුරු කර ඊළඟ විකිණීම අරඹන්න') },
          { key: 'Esc', text: t('Close a window', 'කවුළුවක් වසන්න') },
          { key: 'F11', text: t('Full screen on or off', 'සම්පූර්ණ තිරය ලබා දීම / ඉවත් කිරීම') },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------- Selling --- */
  {
    id: 'new-sale',
    permission: P.SALES_POS,
    group: 'selling',
    roles: ALL,
    icon: ScanBarcode,
    title: t('Making a sale', 'විකිණීමක් කිරීම'),
    intro: t('From the first scan to the printed receipt.', 'පළමු ස්කෑන් කිරීමේ සිට රිසිට්පත මුද්‍රණය වන තෙක්.'),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Click **New sale** in the menu, or press **F1**.',
            'මෙනුවේ **New sale** ක්ලික් කරන්න, නැතහොත් **F1** ඔබන්න.',
          ),
          t(
            '**Scan** each part with the barcode scanner. Scanning the same part again adds one more.',
            'සෑම කොටසක්ම බාකෝඩ් ස්කෑනරයෙන් **ස්කෑන්** කරන්න. එකම කොටස නැවත ස්කෑන් කළ විට ප්‍රමාණය එකකින් වැඩි වේ.',
          ),
          t(
            'No barcode? Type the name, part number, brand or vehicle in the search box and choose the item.',
            'බාකෝඩ් නැද්ද? සෙවුම් කොටුවේ නම, පාර්ට් අංකය, වෙළඳ නාමය හෝ වාහනය ටයිප් කර භාණ්ඩය තෝරන්න.',
          ),
          t(
            'Change the **quantity**, **price** or **discount** on a line if needed.',
            'අවශ්‍ය නම් පේළියේ **ප්‍රමාණය**, **මිල** හෝ **වට්ටම** වෙනස් කරන්න.',
          ),
          t(
            'Press **Charge** (**F9**) and check the bill with the customer.',
            '**Charge** (**F9**) ඔබා පාරිභෝගිකයා සමඟ බිල පරීක්ෂා කරන්න.',
          ),
          t(
            'Choose **Cash**, **Card** or **Credit**, then press **Confirm** (or Enter). The receipt prints and the stock goes down.',
            '**Cash**, **Card** හෝ **Credit** තෝරා **Confirm** (හෝ Enter) ඔබන්න. රිසිට්පත මුද්‍රණය වන අතර තොගය අඩු වේ.',
          ),
          t('Press **Enter** for the next customer.', 'ඊළඟ පාරිභෝගිකයා සඳහා **Enter** ඔබන්න.'),
        ],
      },
      {
        type: 'note',
        text: t(
          'The bill on the screen is saved by itself. If the computer restarts in the middle of a bill, it is still there when you come back.',
          'තිරයේ ඇති බිල ස්වයංක්‍රීයව සුරැකේ. බිලක් අතරතුර පරිගණකය නැවත ආරම්භ වුවද, ඔබ නැවත පැමිණි විට එය එලෙසම තිබේ.',
        ),
      },
      {
        type: 'note',
        text: t(
          'If you change a price, the line shows **Price changed** with the system price crossed out. This is allowed, and the owner can see it.',
          'ඔබ මිලක් වෙනස් කළහොත්, පේළියේ **Price changed** ලෙසත් පද්ධති මිල කපා හැර ඇති ලෙසත් පෙන්වයි. මෙය කළ හැකි අතර අයිතිකරුට එය දැකිය හැක.',
        ),
      },
    ],
  },
  {
    id: 'finding-items',
    permission: P.SALES_POS,
    group: 'selling',
    roles: ALL,
    icon: Search,
    title: t('Finding an item', 'භාණ්ඩයක් සොයා ගැනීම'),
    intro: t('Many ways to find the right part quickly.', 'නිවැරදි කොටස ඉක්මනින් සොයා ගැනීමට ක්‍රම කිහිපයක්.'),
    blocks: [
      {
        type: 'table',
        head: [t('Type this', 'මෙය ටයිප් කරන්න'), t('Example', 'උදාහරණය')],
        rows: [
          [t('Item name', 'භාණ්ඩයේ නම'), t('brake pad', 'brake pad')],
          [t('Vehicle model', 'වාහන මාදිලිය'), t('axio, hiace', 'axio, hiace')],
          [t('Part number', 'පාර්ට් අංකය'), t('04465-12610', '04465-12610')],
          [t('Brand', 'වෙළඳ නාමය'), t('denso', 'denso')],
          [t('Item code, then Enter', 'භාණ්ඩ කේතය, පසුව Enter'), t('SM00012', 'SM00012')],
        ],
      },
      {
        type: 'list',
        items: [
          t(
            'Use the **↑ ↓** arrow keys and **Enter** to pick from the list.',
            'ලැයිස්තුවෙන් තෝරා ගැනීමට **↑ ↓** ඊතල යතුරු සහ **Enter** භාවිතා කරන්න.',
          ),
          t(
            'Items with no stock are greyed out and cannot be sold.',
            'තොගය නැති භාණ්ඩ අළු පැහැයෙන් පෙන්වන අතර ඒවා විකිණිය නොහැක.',
          ),
          t(
            'If a scanned code is not found, search by name. If the item is really missing, ask an admin to add it.',
            'ස්කෑන් කළ කේතය හමු නොවුවහොත් නමින් සොයන්න. භාණ්ඩය ඇත්තටම නොමැති නම් එය එක් කිරීමට පරිපාලකගෙන් ඉල්ලන්න.',
          ),
        ],
      },
    ],
  },
  {
    id: 'discounts',
    permission: P.SALES_POS,
    group: 'selling',
    roles: ALL,
    icon: Percent,
    title: t('Discounts', 'වට්ටම්'),
    intro: t(
      'You can give a discount on one line or on the whole bill.',
      'එක් පේළියකට හෝ සම්පූර්ණ බිලටම වට්ටමක් දිය හැක.',
    ),
    blocks: [
      {
        type: 'list',
        items: [
          t(
            'Each discount box has a **%** / **Rs** switch. With **%**, type the percentage (for example 10). With **Rs**, type a fixed amount.',
            'සෑම වට්ටම් කොටුවකම **%** / **Rs** ස්විචයක් ඇත. **%** සමඟ ප්‍රතිශතය (උදා: 10) ද, **Rs** සමඟ ස්ථාවර මුදලක් ද ටයිප් කරන්න.',
          ),
          t(
            'The discount amount in rupees is shown in green under the box. It updates when the quantity or price changes.',
            'රුපියල් වලින් වට්ටම් මුදල කොටුවට යටින් කොළ පැහැයෙන් පෙන්වයි. ප්‍රමාණය හෝ මිල වෙනස් වන විට එය යාවත්කාලීන වේ.',
          ),
          t(
            '**Line discount**: in the bill table. **Bill discount**: on the right, for the whole bill.',
            '**පේළි වට්ටම**: බිල් වගුවේ. **බිල් වට්ටම**: දකුණු පසින්, සම්පූර්ණ බිලටම.',
          ),
          t(
            'Some items already have a discount set by the admin. It is filled in for you, and you can still change it.',
            'සමහර භාණ්ඩ සඳහා පරිපාලක විසින් දැනටමත් වට්ටමක් සකසා ඇත. එය ස්වයංක්‍රීයව පිරවෙන අතර ඔබට එය වෙනස් කළ හැක.',
          ),
        ],
      },
      {
        type: 'warning',
        text: t(
          'You cannot sell below the allowed lowest price. If the system stops you, ask an admin.',
          'අවසර ලත් අවම මිලට වඩා අඩුවෙන් විකිණිය නොහැක. පද්ධතිය ඔබව නවත්වන්නේ නම් පරිපාලකගෙන් විමසන්න.',
        ),
      },
    ],
  },
  {
    id: 'payments',
    permission: P.SALES_POS,
    group: 'selling',
    roles: ALL,
    icon: CreditCard,
    title: t('Taking payment', 'ගෙවීම් ලබා ගැනීම'),
    intro: t('Three ways the customer can pay.', 'පාරිභෝගිකයාට ගෙවිය හැකි ක්‍රම තුනක්.'),
    blocks: [
      {
        type: 'table',
        head: [t('Method', 'ක්‍රමය'), t('What to do', 'කළ යුතු දේ')],
        rows: [
          [
            t('**Cash**', '**Cash** (මුදල්)'),
            t(
              'Type the cash received, or click **Exact** or a note amount. The change is shown in large numbers.',
              'ලැබුණු මුදල ටයිප් කරන්න, නැතහොත් **Exact** හෝ නෝට්ටු අගයක් ක්ලික් කරන්න. ඉතිරි මුදල විශාල අකුරින් පෙන්වයි.',
            ),
          ],
          [
            t('**Card**', '**Card** (කාඩ්)'),
            t(
              'Optional: enter the last 4 digits or the approval code.',
              'අවශ්‍ය නම්: අවසාන ඉලක්කම් 4 හෝ අනුමැති කේතය ඇතුළත් කරන්න.',
            ),
          ],
          [
            t('**Credit**', '**Credit** (ණය)'),
            t(
              'Choose the customer, or type a new name and phone number. The amount is added to their balance.',
              'පාරිභෝගිකයා තෝරන්න, නැතහොත් නව නමක් සහ දුරකථන අංකයක් ටයිප් කරන්න. මුදල ඔවුන්ගේ ශේෂයට එකතු වේ.',
            ),
          ],
        ],
      },
      {
        type: 'tip',
        text: t(
          'Always count the cash in front of the customer before pressing **Confirm**.',
          '**Confirm** එබීමට පෙර සැමවිටම පාරිභෝගිකයා ඉදිරිපිටදී මුදල් ගණන් කරන්න.',
        ),
      },
    ],
  },

  /* ------------------------------------------------------------ After --- */
  {
    id: 'sales-history',
    permission: P.SALES_HISTORY,
    group: 'after',
    roles: ALL,
    icon: Receipt,
    title: t('Sales history and reprinting', 'විකුණුම් ඉතිහාසය සහ නැවත මුද්‍රණය'),
    intro: t('Find any earlier bill.', 'පෙර ඕනෑම බිලක් සොයා ගන්න.'),
    blocks: [
      {
        type: 'steps',
        items: [
          t('Open **Sales history**.', '**Sales history** විවෘත කරන්න.'),
          t('Search by invoice number, or choose the dates.', 'ඉන්වොයිස් අංකයෙන් සොයන්න, නැතහොත් දින තෝරන්න.'),
          t('Click the invoice to see every item on it.', 'එහි සියලු භාණ්ඩ බැලීමට ඉන්වොයිසිය ක්ලික් කරන්න.'),
          t(
            'Click **Reprint** to print it again. Reprints are marked "REPRINT".',
            'නැවත මුද්‍රණය කිරීමට **Reprint** ක්ලික් කරන්න. නැවත මුද්‍රණ "REPRINT" ලෙස සලකුණු වේ.',
          ),
        ],
      },
    ],
  },
  {
    id: 'returns',
    permission: P.SALES_RETURNS,
    group: 'after',
    roles: ALL,
    icon: Undo2,
    title: t('Returns', 'භාණ්ඩ ආපසු ගැනීම'),
    intro: t('When a customer brings a part back.', 'පාරිභෝගිකයෙකු කොටසක් ආපසු ගෙන එන විට.'),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Returns** and type the invoice number from the receipt (for example INV-000123, or just 123). Click **Find invoice**.',
            '**Returns** විවෘත කර රිසිට්පතේ ඉන්වොයිස් අංකය ටයිප් කරන්න (උදා: INV-000123, හෝ 123 පමණක්). **Find invoice** ක්ලික් කරන්න.',
          ),
          t('Click **Return items**.', '**Return items** ක්ලික් කරන්න.'),
          t(
            'Enter how many of each part come back. Untick **Back to stock** if the part is damaged.',
            'එක් එක් කොටසින් ආපසු එන ප්‍රමාණය ඇතුළත් කරන්න. කොටස හානි වී ඇත්නම් **Back to stock** ඉවත් කරන්න.',
          ),
          t(
            'Choose the refund method and the reason, then click **Confirm return**.',
            'මුදල් ආපසු දෙන ක්‍රමය සහ හේතුව තෝරා **Confirm return** ක්ලික් කරන්න.',
          ),
        ],
      },
      {
        type: 'note',
        text: t(
          'The refund is worked out by the system, including any discount on the original bill.',
          'ආපසු ගෙවිය යුතු මුදල, මුල් බිලේ තිබූ වට්ටම් ද ඇතුළුව පද්ධතිය විසින් ගණනය කරයි.',
        ),
      },
    ],
  },
  {
    id: 'manual-bills',
    permission: P.MANUAL_BILLS,
    group: 'after',
    roles: ALL,
    icon: FilePen,
    title: t('Manual bills', 'අතින් ලියන බිල්පත්'),
    intro: t(
      'For goods that are not items in the system yet. You type the item, price and discount by hand.',
      'පද්ධතියේ තවම නැති භාණ්ඩ සඳහා. භාණ්ඩය, මිල සහ වට්ටම ඔබ අතින් ටයිප් කරයි.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Manual bills** and click **New manual bill**.',
            '**Manual bills** විවෘත කර **New manual bill** ක්ලික් කරන්න.',
          ),
          t(
            'Optional: type the customer name, phone and vehicle number.',
            'අවශ්‍ය නම්: පාරිභෝගිකයාගේ නම, දුරකථනය සහ වාහන අංකය ටයිප් කරන්න.',
          ),
          t(
            'On each line type the **Item name**, **Qty**, **Price** and any **Discount** in rupees. Press **Enter** in the price box to go to the next line.',
            'සෑම පේළියකම **Item name**, **Qty**, **Price** සහ ඇත්නම් රුපියල් වලින් **Discount** ටයිප් කරන්න. ඊළඟ පේළියට යාමට මිල කොටුවේ **Enter** ඔබන්න.',
          ),
          t(
            'Choose **Cash** or **Card**, add a bill discount if needed, then click **Save & print**.',
            '**Cash** හෝ **Card** තෝරන්න, අවශ්‍ය නම් බිල් වට්ටමක් එක් කර **Save & print** ක්ලික් කරන්න.',
          ),
        ],
      },
      {
        type: 'note',
        text: t(
          'Manual bills get their own numbers (MB-000001). They do not change stock and do not appear in Sales history. To print one again, open it in **Manual bills** and click **Reprint**. Only an admin can cancel a manual bill.',
          'අතින් ලියන බිල්පත් වලට වෙනම අංක ලැබේ (MB-000001). ඒවා තොගය වෙනස් නොකරන අතර Sales history හි නොපෙන්වයි. නැවත මුද්‍රණය කිරීමට **Manual bills** හි එය විවෘත කර **Reprint** ක්ලික් කරන්න. අතින් ලියන බිලක් අවලංගු කළ හැක්කේ පරිපාලකයෙකුට පමණි.',
        ),
      },
    ],
  },
  {
    id: 'customers',
    permission: P.CUSTOMERS_MANAGE,
    group: 'after',
    roles: ALL,
    icon: Users,
    title: t('Customers and credit', 'පාරිභෝගිකයින් සහ ණය'),
    intro: t('Customers who buy on credit and pay later.', 'ණයට මිලදී ගෙන පසුව ගෙවන පාරිභෝගිකයින්.'),
    blocks: [
      {
        type: 'list',
        items: [
          t(
            '**Customers** lists every customer and how much they still owe.',
            '**Customers** හි සියලු පාරිභෝගිකයින් සහ ඔවුන් තවම ගෙවිය යුතු මුදල පෙන්වයි.',
          ),
          t(
            'Click the book icon to see the account: every bill and payment.',
            'ගිණුම බැලීමට පොත් අයිකනය ක්ලික් කරන්න: සියලු බිල් සහ ගෙවීම්.',
          ),
          t(
            'When the customer pays, click **Receive payment**, type the amount and save.',
            'පාරිභෝගිකයා ගෙවන විට **Receive payment** ක්ලික් කර, මුදල ටයිප් කර සුරකින්න.',
          ),
        ],
      },
    ],
  },

  /* ------------------------------------------------------------ Items --- */
  {
    id: 'items-cashier',
    permission: P.ITEMS_VIEW,
    group: 'items',
    roles: ALL,
    icon: Package,
    title: t('Checking stock', 'තොගය පරීක්ෂා කිරීම'),
    intro: t('Is it in stock, and where is it kept?', 'තොගයේ තිබේද, එය තබා ඇත්තේ කොහේද?'),
    blocks: [
      {
        type: 'list',
        items: [
          t('Open **Items** and search like on the sale screen.', '**Items** විවෘත කර විකුණුම් තිරයේ මෙන්ම සොයන්න.'),
          t(
            'The **Stock** column shows how many are left, and **Rack** shows where it is kept.',
            '**Stock** තීරුවේ ඉතිරි ප්‍රමාණය ද, **Rack** තීරුවේ එය තබා ඇති ස්ථානය ද පෙන්වයි.',
          ),
          t(
            'A green badge such as **-10%** means the item has a discount.',
            '**-10%** වැනි කොළ ලේබලයකින් භාණ්ඩයට වට්ටමක් ඇති බව පෙන්වයි.',
          ),
          t(
            'The red number next to **Items** in the menu is the number of items running low.',
            'මෙනුවේ **Items** අසල ඇති රතු අංකය, තොගය අඩු වෙමින් පවතින භාණ්ඩ ගණනයි.',
          ),
        ],
      },
    ],
  },
  {
    id: 'labels',
    permission: P.ITEMS_VIEW,
    group: 'items',
    roles: ALL,
    icon: Barcode,
    title: t('Printing barcode labels', 'බාකෝඩ් ලේබල් මුද්‍රණය'),
    intro: t(
      'Stick a label on parts so they scan at the counter.',
      'කවුන්ටරයේදී ස්කෑන් කිරීමට හැකි වන සේ කොටස් මත ලේබල් අලවන්න.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'On the **Items** screen, click the **barcode icon** on the item’s row.',
            '**Items** තිරයේ, භාණ්ඩයේ පේළියේ ඇති **බාකෝඩ් අයිකනය** ක්ලික් කරන්න.',
          ),
          t(
            'Type how many labels you need, or tap 1, 5, 10, 20, 50, 100 or **In stock**.',
            'අවශ්‍ය ලේබල් ගණන ටයිප් කරන්න, නැතහොත් 1, 5, 10, 20, 50, 100 හෝ **In stock** තෝරන්න.',
          ),
          t(
            'Switch the item name, part number, price or shop name on or off. Your choice is remembered.',
            'භාණ්ඩ නාමය, පාර්ට් අංකය, මිල හෝ වෙළඳසැලේ නම පෙන්වීම ලබා දෙන්න / ඉවත් කරන්න. ඔබගේ තේරීම මතක තබා ගනී.',
          ),
          t('Click **Print**.', '**Print** ක්ලික් කරන්න.'),
        ],
      },
      {
        type: 'tip',
        text: t(
          'A printed label scans straight away. Nothing else has to be entered.',
          'මුද්‍රණය කළ ලේබලය වහාම ස්කෑන් කළ හැක. වෙනත් කිසිවක් ඇතුළත් කිරීම අවශ්‍ය නැත.',
        ),
      },
    ],
  },

  /* ------------------------------------------------------------ Admin --- */
  {
    id: 'admin-overview',
    group: 'admin',
    roles: ADMIN,
    icon: ShieldCheck,
    title: t('What admins can do', 'පරිපාලකයින්ට කළ හැකි දේ'),
    intro: t(
      'Admins see everything a cashier sees, plus buying prices, profit and the screens below.',
      'අයකැමියෙකුට පෙනෙන සියල්ල සමඟ, මිලදී ගැනීමේ මිල, ලාභය සහ පහත තිර පරිපාලකයින්ට පෙනේ.',
    ),
    blocks: [
      {
        type: 'table',
        head: [t('Task', 'කාර්යය'), t('Where', 'කොහේද')],
        rows: [
          [
            t('Add or edit items and prices', 'භාණ්ඩ සහ මිල එක් කිරීම / වෙනස් කිරීම'),
            t('Items → Add item, or click an item', 'Items → Add item, හෝ භාණ්ඩයක් ක්ලික් කරන්න'),
          ],
          [
            t('Record a delivery from a supplier', 'සැපයුම්කරුවෙකුගෙන් ලැබුණු භාණ්ඩ සටහන් කිරීම'),
            t('Receive stock', 'Receive stock'),
          ],
          [
            t('Correct stock after counting or damage', 'ගණන් කිරීමෙන් හෝ හානියෙන් පසු තොගය නිවැරදි කිරීම'),
            t('Stock adjustments', 'Stock adjustments'),
          ],
          [
            t('Categories, brands, vehicles, suppliers', 'කාණ්ඩ, වෙළඳ නාම, වාහන, සැපයුම්කරුවන්'),
            t('Catalogue and Inventory menus', 'Catalogue සහ Inventory මෙනු'),
          ],
          [t('Sales, profit and stock reports', 'විකුණුම්, ලාභ සහ තොග වාර්තා'), t('Reports', 'Reports')],
          [t('Count the cash at closing time', 'වසන වේලාවේ මුදල් ගණන් කිරීම'), t('Day end', 'Day end')],
          [t('Staff accounts and passwords', 'සේවක ගිණුම් සහ මුරපද'), t('Users', 'Users')],
          [t('Who did what', 'කවුද මොනවද කළේ'), t('Activity log', 'Activity log')],
          [
            t('Shop details, printers, backups, updates', 'වෙළඳසැල් විස්තර, මුද්‍රණ යන්ත්‍ර, උපස්ථ, යාවත්කාලීන'),
            t('Settings', 'Settings'),
          ],
        ],
      },
    ],
  },
  {
    id: 'admin-items',
    permission: P.ITEMS_MANAGE,
    group: 'admin',
    roles: ADMIN,
    icon: PackagePlus,
    title: t('Adding and editing items', 'භාණ්ඩ එක් කිරීම සහ සංස්කරණය'),
    intro: t(
      'Keep the catalogue correct so the counter runs smoothly.',
      'කවුන්ටරය සුමටව ක්‍රියා කිරීමට නාමාවලිය නිවැරදිව තබා ගන්න.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Items** and click **Add item**, or click an item to edit it.',
            '**Items** විවෘත කර **Add item** ක්ලික් කරන්න, නැතහොත් සංස්කරණයට භාණ්ඩයක් ක්ලික් කරන්න.',
          ),
          t(
            'Fill in the name, **Part number (OEM)**, **Category**, **Brand**, **Part type** and **Rack / shelf**.',
            'නම, **Part number (OEM)**, **Category**, **Brand**, **Part type** සහ **Rack / shelf** පුරවන්න.',
          ),
          t(
            'Add the vehicles the part fits (make, model and years). Cashiers can then find it by typing the vehicle.',
            'කොටස ගැළපෙන වාහන (නිෂ්පාදකයා, මාදිලිය සහ වසර) එක් කරන්න. එවිට අයකැමියන්ට වාහනය ටයිප් කර එය සොයා ගත හැක.',
          ),
          t(
            "Enter the **Supplier price** (the price on the supplier's list). If the supplier gives a discount, type it in **Supplier discount %**. The **Buying price** is worked out for you: Rs. 1,000 with 20% becomes Rs. 800.",
            '**Supplier price** (සැපයුම්කරුගේ ලැයිස්තුවේ මිල) ඇතුළත් කරන්න. සැපයුම්කරු වට්ටමක් දෙයි නම්, එය **Supplier discount %** හි ටයිප් කරන්න. **Buying price** ස්වයංක්‍රීයව ගණනය වේ: රු. 1,000 20% සමඟ රු. 800 වේ.',
          ),
          t(
            'Type a **Markup %** (for example 25) and the **Selling price** changes straight away: Rs. 800 at 25% becomes Rs. 1,000. You can also type the selling price yourself.',
            '**Markup %** එකක් (උදා: 25) ටයිප් කළ විගස **Selling price** වෙනස් වේ: රු. 800 25% සමඟ රු. 1,000 වේ. විකුණුම් මිල ඔබටම ටයිප් කිරීමටද හැක.',
          ),
          t(
            'Optional: a **Discount %** that is filled in on every bill, and a **Low stock alert at** level.',
            'අවශ්‍ය නම්: සෑම බිලකම ස්වයංක්‍රීයව පිරවෙන **Discount %** සහ **Low stock alert at** මට්ටම.',
          ),
          t(
            'Press **Enter** or click **Save changes**. The cursor goes back to the search box, ready for the next item.',
            '**Enter** ඔබන්න හෝ **Save changes** ක්ලික් කරන්න. කර්සරය නැවත සෙවුම් කොටුවට පැමිණේ, ඊළඟ භාණ්ඩය සෙවීමට සූදානම්ව.',
          ),
        ],
      },
      {
        type: 'list',
        items: [
          t(
            'Scanned a code that is not in the system? On the sale screen you are offered to add it as a new item straight away.',
            'පද්ධතියේ නැති කේතයක් ස්කෑන් කළාද? විකුණුම් තිරයේදීම එය නව භාණ්ඩයක් ලෙස එක් කිරීමට ඔබට අවස්ථාව ලැබේ.',
          ),
          t(
            'An item no longer sold can be **deactivated** (power icon). It disappears from the counter but its history is kept.',
            'තවදුරටත් නොවිකුණන භාණ්ඩයක් **අක්‍රිය** කළ හැක (power අයිකනය). එය කවුන්ටරයෙන් ඉවත් වන නමුත් ඉතිහාසය ආරක්ෂා වේ.',
          ),
          t(
            'The clock icon shows every stock movement of an item.',
            'ඔරලෝසු අයිකනය මගින් භාණ්ඩයක සියලු තොග චලනයන් පෙන්වයි.',
          ),
        ],
      },
      {
        type: 'warning',
        text: t(
          'The system warns you when the selling price, or the price after discount, is lower than the buying price.',
          'විකුණුම් මිල හෝ වට්ටමෙන් පසු මිල, මිලදී ගැනීමේ මිලට වඩා අඩු වූ විට පද්ධතිය ඔබට අනතුරු අඟවයි.',
        ),
      },
    ],
  },
  {
    id: 'admin-receive',
    permission: P.STOCK_RECEIVE,
    group: 'admin',
    roles: ADMIN,
    icon: Truck,
    title: t('Receiving stock and paying suppliers', 'තොග ලැබීම සහ සැපයුම්කරුවන්ට ගෙවීම'),
    intro: t(
      'Record every delivery so stock and costs stay right.',
      'තොගය සහ පිරිවැය නිවැරදිව තබා ගැනීමට සෑම භාණ්ඩ ලැබීමක්ම සටහන් කරන්න.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Receive stock** and click **Receive stock**.',
            '**Receive stock** විවෘත කර **Receive stock** ක්ලික් කරන්න.',
          ),
          t(
            'Choose the supplier and add each item with its quantity and buying price.',
            'සැපයුම්කරු තෝරා එක් එක් භාණ්ඩය එහි ප්‍රමාණය සහ මිලදී ගැනීමේ මිල සමඟ එක් කරන්න.',
          ),
          t(
            'If the price has changed, enter the new selling price on the line.',
            'මිල වෙනස් වී ඇත්නම්, පේළියේ නව විකුණුම් මිල ඇතුළත් කරන්න.',
          ),
          t(
            'Optional: **Amount to pay supplier** (their invoice) and **Paid now**. The screen shows the balance left to pay.',
            'අවශ්‍ය නම්: **Amount to pay supplier** (ඔවුන්ගේ ඉන්වොයිසිය) සහ **Paid now**. ගෙවීමට ඉතිරි ශේෂය තිරයේ පෙන්වයි.',
          ),
          t('Save. The stock goes up straight away.', 'සුරකින්න. තොගය වහාම වැඩි වේ.'),
        ],
      },
      {
        type: 'note',
        text: t(
          'To pay a balance later, click the delivery and use **Record payment** (amount, date and a note such as a cheque number). A delivery can be paid in parts. **Reports → Supplier payments** shows what is still owed.',
          'පසුව ශේෂය ගෙවීමට, භාණ්ඩ ලැබීම ක්ලික් කර **Record payment** භාවිතා කරන්න (මුදල, දිනය සහ චෙක්පත් අංකය වැනි සටහනක්). කොටස් වශයෙන් ගෙවිය හැක. **Reports → Supplier payments** හි තවම ගෙවිය යුතු මුදල පෙන්වයි.',
        ),
      },
    ],
  },
  {
    id: 'admin-adjust',
    permission: P.STOCK_ADJUST,
    group: 'admin',
    roles: ADMIN,
    icon: ClipboardList,
    title: t('Stock adjustments', 'තොග සකස් කිරීම්'),
    intro: t(
      'When the count on the shelf is different from the system.',
      'රාක්කයේ ගණන පද්ධතියේ ගණනට වඩා වෙනස් වූ විට.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Stock adjustments** and click **New adjustment**.',
            '**Stock adjustments** විවෘත කර **New adjustment** ක්ලික් කරන්න.',
          ),
          t(
            'Choose the item and enter how many to add or remove.',
            'භාණ්ඩය තෝරා එක් කළ යුතු හෝ ඉවත් කළ යුතු ප්‍රමාණය ඇතුළත් කරන්න.',
          ),
          t(
            'Choose the **Reason** (count, damage, and so on) and add a note.',
            '**Reason** (ගණන් කිරීම, හානිය ආදිය) තෝරා සටහනක් එක් කරන්න.',
          ),
        ],
      },
      {
        type: 'tip',
        text: t(
          'Every adjustment is saved with your name and can be seen later.',
          'සෑම සකස් කිරීමක්ම ඔබගේ නමින් සුරැකෙන අතර පසුව බැලිය හැක.',
        ),
      },
    ],
  },
  {
    id: 'admin-catalogue',
    permission: [P.CATEGORIES_MANAGE, P.BRANDS_MANAGE, P.VEHICLES_MANAGE, P.SUPPLIERS_MANAGE],
    group: 'admin',
    roles: ADMIN,
    icon: Tags,
    title: t('Categories, brands, vehicles and suppliers', 'කාණ්ඩ, වෙළඳ නාම, වාහන සහ සැපයුම්කරුවන්'),
    intro: t('The lists used when you add items.', 'භාණ්ඩ එක් කරන විට භාවිතා වන ලැයිස්තු.'),
    blocks: [
      {
        type: 'list',
        items: [
          t('**Categories**: groups such as Brakes or Filters.', '**Categories**: Brakes හෝ Filters වැනි කණ්ඩායම්.'),
          t(
            '**Brands**: the maker of the part, such as Denso or 555.',
            '**Brands**: කොටස නිෂ්පාදනය කළ සමාගම, උදා: Denso හෝ 555.',
          ),
          t(
            '**Vehicles**: makes and models, such as Toyota Axio.',
            '**Vehicles**: නිෂ්පාදකයා සහ මාදිලිය, උදා: Toyota Axio.',
          ),
          t(
            '**Suppliers**: who you buy from, with phone numbers.',
            '**Suppliers**: ඔබ මිලදී ගන්නා අය, දුරකථන අංක සමඟ.',
          ),
        ],
      },
    ],
  },
  {
    id: 'admin-reports',
    group: 'admin',
    roles: ADMIN,
    icon: BarChart3,
    title: t('Reports', 'වාර්තා'),
    intro: t(
      'Choose the dates at the top (Today, 7 days, This month…). Most reports can be exported to Excel (CSV).',
      'ඉහළින් දින තෝරන්න (Today, 7 days, This month…). බොහෝ වාර්තා Excel (CSV) ලෙස බාගත කළ හැක.',
    ),
    blocks: [
      {
        type: 'table',
        head: [t('Report', 'වාර්තාව'), t('Answers the question', 'පිළිතුරු දෙන ප්‍රශ්නය')],
        rows: [
          [
            t('**Sales & profit**', '**Sales & profit**'),
            t('How much did we sell and earn each day?', 'දිනපතා කොපමණ විකුණුවාද, කොපමණ ලාභ ලැබුවාද?'),
          ],
          [
            t('**Profit by item**', '**Profit by item**'),
            t('Which items make the most profit?', 'වැඩිම ලාභයක් ලබා දෙන භාණ්ඩ මොනවාද?'),
          ],
          [
            t('**Price changes**', '**Price changes**'),
            t('Who changed a price on a bill, and by how much?', 'බිලක මිල වෙනස් කළේ කවුද, කොපමණකින්ද?'),
          ],
          [t('**Staff**', '**Staff**'), t('How much did each cashier sell?', 'එක් එක් අයකැමියා කොපමණ විකුණුවාද?')],
          [
            t('**Stock value**', '**Stock value**'),
            t('How much money is held in stock?', 'තොගයේ කොපමණ මුදලක් රැඳී තිබේද?'),
          ],
          [
            t('**Reorder list**', '**Reorder list**'),
            t('What should we order, and from which supplier?', 'ඇණවුම් කළ යුත්තේ මොනවාද, කුමන සැපයුම්කරුගෙන්ද?'),
          ],
          [
            t('**Not selling**', '**Not selling**'),
            t('Which items have not sold for 30–365 days?', 'දින 30–365 ක් තිස්සේ නොවිකුණුණු භාණ්ඩ මොනවාද?'),
          ],
          [
            t('**Supplier payments**', '**Supplier payments**'),
            t(
              'How much have we paid suppliers, and what is still owed?',
              'සැපයුම්කරුවන්ට කොපමණ ගෙවා ඇත්ද, තවම කොපමණ ගෙවිය යුතුද?',
            ),
          ],
          [
            t('**Manual bills**', '**Manual bills**'),
            t(
              'How much was billed by hand, and which typed items sold? Kept apart from sales and profit.',
              'අතින් ටයිප් කළ බිල්පත් කොපමණද, විකුණුණු භාණ්ඩ මොනවාද? විකුණුම් සහ ලාභයෙන් වෙන්ව තබා ඇත.',
            ),
          ],
        ],
      },
    ],
  },
  {
    id: 'admin-reorder',
    group: 'admin',
    roles: ADMIN,
    icon: ShoppingCart,
    title: t('Low stock and ordering', 'අඩු තොගය සහ ඇණවුම් කිරීම'),
    intro: t('Never run out of the parts that sell.', 'විකිණෙන කොටස් කිසිදා අවසන් නොවී තබා ගන්න.'),
    blocks: [
      {
        type: 'list',
        items: [
          t(
            'Each item has a **Low stock alert at** level. Items at or below it show in red on the menu and on the dashboard.',
            'සෑම භාණ්ඩයකටම **Low stock alert at** මට්ටමක් ඇත. එම මට්ටමේ හෝ ඊට අඩු භාණ්ඩ මෙනුවේ සහ dashboard හි රතු පැහැයෙන් පෙන්වයි.',
          ),
          t(
            '**Reports → Reorder list** groups them by supplier and suggests how many to order, with the estimated cost.',
            '**Reports → Reorder list** මගින් ඒවා සැපයුම්කරු අනුව කාණ්ඩ කර, ඇණවුම් කළ යුතු ප්‍රමාණය සහ ඇස්තමේන්තු පිරිවැය යෝජනා කරයි.',
          ),
          t(
            'Use **Export to Excel (CSV)** to send the list to a supplier.',
            'ලැයිස්තුව සැපයුම්කරුවෙකුට යැවීමට **Export to Excel (CSV)** භාවිතා කරන්න.',
          ),
          t(
            '**Reports → Not selling** shows items holding money with no sales. Use it to decide what to discount or stop ordering.',
            '**Reports → Not selling** හි විකුණුම් නොමැතිව මුදල් රඳවා ගෙන ඇති භාණ්ඩ පෙන්වයි. වට්ටම් දිය යුත්තේ හෝ ඇණවුම් නැවැත්විය යුත්තේ කුමක්දැයි තීරණය කිරීමට එය භාවිතා කරන්න.',
          ),
        ],
      },
    ],
  },
  {
    id: 'admin-day-end',
    group: 'admin',
    roles: ADMIN,
    icon: Wallet,
    title: t('Day end', 'දවස අවසන් කිරීම'),
    intro: t('Count the cash drawer at closing time.', 'වසන වේලාවේ මුදල් ලාච්චුව ගණන් කරන්න.'),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Day end**. It shows today’s bills, cash, card and credit sales, and cash refunds.',
            '**Day end** විවෘත කරන්න. එහි අද බිල්, මුදල්, කාඩ් සහ ණය විකුණුම් සහ මුදල් ආපසු ගෙවීම් පෙන්වයි.',
          ),
          t(
            'Enter the **Opening cash (float)** you started with.',
            'ඔබ ආරම්භ කළ **Opening cash (float)** ඇතුළත් කරන්න.',
          ),
          t('Count the drawer and enter the **Counted cash**.', 'ලාච්චුව ගණන් කර **Counted cash** ඇතුළත් කරන්න.'),
          t(
            'Check the difference with **Expected in drawer**, add a note, and close the day.',
            '**Expected in drawer** සමඟ වෙනස පරීක්ෂා කර, සටහනක් එක් කර දවස වසන්න.',
          ),
        ],
      },
      {
        type: 'tip',
        text: t('Earlier days are listed under **Previous days**.', 'පෙර දින **Previous days** යටතේ ලැයිස්තුගත කර ඇත.'),
      },
    ],
  },
  {
    id: 'admin-users',
    group: 'admin',
    roles: ADMIN,
    icon: UserCog,
    title: t('Staff accounts, roles and access', 'සේවක ගිණුම්, භූමිකා සහ ප්‍රවේශය'),
    intro: t(
      'Give every person their own login, and choose what each one can use.',
      'සෑම පුද්ගලයෙකුටම තමන්ගේම පිවිසුමක් ලබා දී, එක් එක් අයට භාවිත කළ හැකි දේ තෝරන්න.',
    ),
    blocks: [
      {
        type: 'steps',
        items: [
          t(
            'Open **Roles & access** and click **New role** (for example "Store keeper"). Tick what the role can use: New sale, Returns, Manual bills, Add & edit items, Brands and so on. Click **Create role**.',
            '**Roles & access** විවෘත කර **New role** ක්ලික් කරන්න (උදා: "Store keeper"). එම භූමිකාවට භාවිත කළ හැකි දේ තෝරන්න: New sale, Returns, Manual bills, Add & edit items, Brands ආදිය. **Create role** ක්ලික් කරන්න.',
          ),
          t(
            '**Users → Add user**: full name, user name, account type **Staff**, the **Role**, and a temporary password. They choose their own password at the first sign-in.',
            '**Users → Add user**: සම්පූර්ණ නම, පරිශීලක නාමය, ගිණුම් වර්ගය **Staff**, **Role** සහ තාවකාලික මුරපදයක්. පළමු පිවිසුමේදී ඔවුන් තමන්ගේම මුරපදයක් තෝරා ගනී.',
          ),
          t(
            'To change what someone can do, edit their role, or give them another role. It applies straight away; they may need to refresh the page to see new menus.',
            'කෙනෙකුට කළ හැකි දේ වෙනස් කිරීමට, ඔවුන්ගේ භූමිකාව සංස්කරණය කරන්න හෝ වෙනත් භූමිකාවක් දෙන්න. එය වහාම ක්‍රියාත්මක වේ; නව මෙනු දැකීමට පිටුව refresh කිරීමට සිදු විය හැක.',
          ),
        ],
      },
      {
        type: 'list',
        items: [
          t(
            'Forgot password: open the user and set a new temporary password.',
            'මුරපදය අමතක වූ විට: පරිශීලකයා විවෘත කර නව තාවකාලික මුරපදයක් සකසන්න.',
          ),
          t(
            'When someone leaves, untick **Account active**. Their past sales are kept.',
            'කෙනෙකු සේවයෙන් ඉවත් වූ විට **Account active** ඉවත් කරන්න. ඔවුන්ගේ පෙර විකුණුම් ආරක්ෂා වේ.',
          ),
          t(
            'A role that is given to someone cannot be deleted. Move those users to another role first.',
            'කෙනෙකුට දී ඇති භූමිකාවක් මැකිය නොහැක. පළමුව එම පරිශීලකයින් වෙනත් භූමිකාවකට මාරු කරන්න.',
          ),
        ],
      },
      {
        type: 'warning',
        text: t(
          'Reports, Day end, Users and roles, Activity log, Settings and backups, and profit on sales are always for admins only. They cannot be given to a role. **Add & edit items** and **Receive stock** show buying prices, so give them only to people you trust.',
          'Reports, Day end, Users and roles, Activity log, Settings සහ backups, සහ විකුණුම් ලාභය සැමවිටම පරිපාලකයින්ට පමණි. ඒවා භූමිකාවකට දිය නොහැක. **Add & edit items** සහ **Receive stock** මිලදී ගැනීමේ මිල පෙන්වන බැවින්, ඒවා විශ්වාසවන්ත අයට පමණක් දෙන්න.',
        ),
      },
    ],
  },
  {
    id: 'admin-activity',
    group: 'admin',
    roles: ADMIN,
    icon: History,
    title: t('Activity log', 'ක්‍රියාකාරකම් සටහන'),
    intro: t('Who did what, and when.', 'කවුද, මොනවද, කවදාද කළේ.'),
    blocks: [
      {
        type: 'list',
        items: [
          t(
            '**Activity log** records sign-ins, price changes, returns, stock changes and settings changes.',
            '**Activity log** හි පිවිසීම්, මිල වෙනස් කිරීම්, භාණ්ඩ ආපසු ගැනීම්, තොග වෙනස්කම් සහ සැකසුම් වෙනස්කම් සටහන් වේ.',
          ),
          t(
            'Use the search box to find an action or a person.',
            'ක්‍රියාවක් හෝ පුද්ගලයෙකු සොයා ගැනීමට සෙවුම් කොටුව භාවිතා කරන්න.',
          ),
          t(
            'Sales history and Sales & profit show the profit on every bill.',
            'Sales history සහ Sales & profit හි සෑම බිලකම ලාභය පෙන්වයි.',
          ),
        ],
      },
    ],
  },
  {
    id: 'admin-settings',
    group: 'admin',
    roles: ADMIN,
    icon: Settings,
    title: t('Settings', 'සැකසුම්'),
    intro: t('Set these up once.', 'මේවා එක් වරක් සකසන්න.'),
    blocks: [
      {
        type: 'table',
        head: [t('Tab', 'ටැබය'), t('What it is for', 'එය කුමක් සඳහාද')],
        rows: [
          [
            t('**Shop**', '**Shop**'),
            t(
              'Name, address, phone and receipt footer. Also **Allow cashiers to sell below buying price**.',
              'නම, ලිපිනය, දුරකථනය සහ රිසිට්පතේ පාදකය. එසේම **Allow cashiers to sell below buying price**.',
            ),
          ],
          [
            t('**Printer**', '**Printer**'),
            t(
              'Receipt printer, and the **Barcode label printer**: printer, label size on the roll, labels across. Click **Print a test label**.',
              'රිසිට් මුද්‍රකය සහ **Barcode label printer**: මුද්‍රකය, රෝලයේ ලේබල ප්‍රමාණය, හරහා ලේබල ගණන. **Print a test label** ක්ලික් කරන්න.',
            ),
          ],
          [
            t('**Backup**', '**Backup**'),
            t(
              'Backups are made by themselves. Use **Download** to keep an extra copy.',
              'උපස්ථ ස්වයංක්‍රීයව සෑදේ. අමතර පිටපතක් තබා ගැනීමට **Download** භාවිතා කරන්න.',
            ),
          ],
          [
            t('**Updates**', '**Updates**'),
            t('The version you are using and **What’s new**.', 'ඔබ භාවිතා කරන අනුවාදය සහ **What’s new**.'),
          ],
        ],
      },
      {
        type: 'warning',
        text: t(
          'Restoring a backup replaces all current data. Only do it when you are sure.',
          'උපස්ථයක් ප්‍රතිස්ථාපනය කිරීමෙන් දැනට ඇති සියලු දත්ත ඉවත් වී උපස්ථයේ දත්ත පැමිණේ. ඔබට විශ්වාස නම් පමණක් එය කරන්න.',
        ),
      },
    ],
  },

  /* ------------------------------------------------------------- Help --- */
  {
    id: 'whats-new',
    group: 'help',
    roles: ALL,
    icon: Sparkles,
    title: t('Updates and what’s new', 'යාවත්කාලීන සහ අලුත් දේ'),
    intro: t('The system gets better over time.', 'පද්ධතිය කාලයත් සමඟ වැඩිදියුණු වේ.'),
    blocks: [
      {
        type: 'list',
        items: [
          t(
            'After an update, a **What’s new** window shows the new features and fixes once.',
            'යාවත්කාලීනයකින් පසු, **What’s new** කවුළුව මගින් නව විශේෂාංග සහ නිවැරදි කිරීම් එක් වරක් පෙන්වයි.',
          ),
          t(
            'To see it again, click the version number at the bottom of the menu.',
            'එය නැවත බැලීමට මෙනුවේ පහළින් ඇති අනුවාද අංකය ක්ලික් කරන්න.',
          ),
          t(
            'On the shop computer, a green bar says when an update is ready. Click **Restart and update** at a quiet time, or just close the system at the end of the day.',
            'වෙළඳසැල් පරිගණකයේ, යාවත්කාලීනයක් සූදානම් වූ විට කොළ පැහැති තීරුවක් පෙන්වයි. කාර්යබහුල නොවන වේලාවක **Restart and update** ක්ලික් කරන්න, නැතහොත් දවස අවසානයේ පද්ධතිය වසා දමන්න.',
          ),
        ],
      },
    ],
  },
  {
    id: 'problems',
    group: 'help',
    roles: ALL,
    icon: LifeBuoy,
    title: t('Common problems', 'පොදු ගැටළු'),
    intro: t('Quick answers before you call for help.', 'උදව් ඉල්ලීමට පෙර ඉක්මන් පිළිතුරු.'),
    blocks: [
      {
        type: 'table',
        head: [t('Problem', 'ගැටළුව'), t('What to do', 'කළ යුතු දේ')],
        rows: [
          [
            t('A red bar says there is no connection', 'සම්බන්ධතාවයක් නැති බව රතු තීරුවක් පවසයි'),
            t(
              'Check the internet or network cable. The bill on the screen is kept; try again when the bar goes away.',
              'අන්තර්ජාලය හෝ ජාල කේබලය පරීක්ෂා කරන්න. තිරයේ ඇති බිල ආරක්ෂා වේ; තීරුව ඉවත් වූ පසු නැවත උත්සාහ කරන්න.',
            ),
          ],
          [
            t('The receipt does not print', 'රිසිට්පත මුද්‍රණය නොවේ'),
            t(
              'Check the printer is on and has paper. Then **Sales history → Reprint**.',
              'මුද්‍රකය ක්‍රියාත්මකද, කඩදාසි තිබේද පරීක්ෂා කරන්න. පසුව **Sales history → Reprint**.',
            ),
          ],
          [
            t('The scanner does nothing', 'ස්කෑනරය ක්‍රියා නොකරයි'),
            t(
              'Press **F2** so the search box is selected, then scan again. Check the scanner cable.',
              'සෙවුම් කොටුව තේරීමට **F2** ඔබා නැවත ස්කෑන් කරන්න. ස්කෑනර් කේබලය පරීක්ෂා කරන්න.',
            ),
          ],
          [
            t('"Item not found"', '"Item not found"'),
            t(
              'Search by name or part number. If it is really missing, ask an admin.',
              'නම හෝ පාර්ට් අංකයෙන් සොයන්න. ඇත්තටම නැත්නම් පරිපාලකගෙන් විමසන්න.',
            ),
          ],
          [
            t('The price or stock looks wrong', 'මිල හෝ තොගය වැරදි ලෙස පෙනේ'),
            t(
              'Do not guess. Tell an admin so the item can be corrected.',
              'අනුමාන නොකරන්න. භාණ්ඩය නිවැරදි කිරීමට පරිපාලකට දන්වන්න.',
            ),
          ],
          [
            t('Locked out after wrong passwords', 'වැරදි මුරපද නිසා අගුළු වැටී ඇත'),
            t(
              'Wait 5 minutes, or ask an admin to reset the password.',
              'විනාඩි 5ක් රැඳී සිටින්න, නැතහොත් මුරපදය නැවත සැකසීමට පරිපාලකගෙන් ඉල්ලන්න.',
            ),
          ],
        ],
      },
    ],
  },
];
