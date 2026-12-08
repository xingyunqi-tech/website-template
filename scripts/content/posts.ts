import type { CategorySlug } from './categories';
import { h2, html, ol, p, ul } from './html';

export interface SeedPost {
  slug: string;
  category: CategorySlug;
  /** 发布日期：年、月（1–12）、日 */
  date: [number, number, number];
  published?: boolean;
  zh: { title: string; summary: string; content: string };
  en: { title: string; summary: string; content: string };
}

/**
 * 开发用的演示内容，写得像真实稿件，方便看排版和双语效果。
 *
 * - 行业观察：通用的贸易知识，内容力求准确，可以直接沿用或改写。
 * - 公司动态：只写不涉及具体业绩的事。
 * - 案例：虚构的场景，客户一律匿名，货量、时间等细节均为示意。
 *   上线前必须换成真实案例，不能把这些当作公司的实际业绩发布。
 */
export const POSTS: SeedPost[] = [
  // ---------------- 行业观察 ----------------
  {
    slug: 'export-documents-checklist',
    category: 'insights',
    date: [2026, 11, 18],
    zh: {
      title: '出口一票货，要准备哪些单证',
      summary:
        '发票、箱单、合同是基础，其余按商品和目的国增减。一份可以直接对照的清单。',
      content: html(
        p(
          '第一次做出口的卖家，最容易卡在单证上：货已经备好，却因为少一份文件订不了舱、报不了关。下面按用途把常见单证列出来，实际需要哪些取决于商品类别和目的国要求。',
        ),
        h2('基础单证'),
        ul([
          '商业发票：写明买卖双方、品名、数量、单价、总价和贸易术语。',
          '装箱单：每箱的品名、数量、毛净重和尺寸。',
          '销售合同或订单。',
          '报关委托书：委托报关行代为申报时使用。',
          '提单或运单：由船公司、航空公司或货代签发。',
        ]),
        h2('视情况需要的单证'),
        ul([
          '原产地证：买方用于享受关税优惠，或目的国清关要求。',
          '检验检疫证书：法检商品，或买方要求第三方检验时。',
          '出口许可证：属于许可证管理的商品。',
          '产品认证与检测报告：目的国对电器、玩具、食品接触材料等的准入要求。',
        ]),
        h2('三个常见问题'),
        ol([
          '发票、箱单、报关单上的品名、数量、重量不一致。三份文件必须对得上。',
          '品名写得太笼统，例如只写“配件”。应写到能判断归类的程度。',
          '到了订舱才发现需要认证。目的国的准入要求应在下单生产前确认。',
        ]),
        p(
          '不确定某类商品需要什么文件时，把品名、材质、用途和目的国告诉我们，我们帮你核对。',
        ),
      ),
    },
    en: {
      title: 'Which documents does an export shipment need?',
      summary:
        'Invoice, packing list and contract are the base; the rest depends on the product and the destination. A checklist you can work through.',
      content: html(
        p(
          'First-time exporters most often get stuck on paperwork: the goods are ready, but a missing document blocks the booking or the customs declaration. Below are the common documents grouped by purpose. What you actually need depends on the product category and the destination country.',
        ),
        h2('Core documents'),
        ul([
          'Commercial invoice: buyer and seller, description, quantity, unit price, total and trade term.',
          'Packing list: contents, quantity, gross and net weight and dimensions per carton.',
          'Sales contract or purchase order.',
          'Customs power of attorney, when a broker declares on your behalf.',
          'Bill of lading or waybill, issued by the carrier or forwarder.',
        ]),
        h2('Documents needed in some cases'),
        ul([
          'Certificate of origin: for preferential duty rates or destination clearance.',
          'Inspection certificates: for regulated goods, or when the buyer asks for third-party inspection.',
          'Export license: for goods under license control.',
          'Product certifications and test reports required by the destination market.',
        ]),
        h2('Three common problems'),
        ol([
          'Description, quantity or weight differ between invoice, packing list and declaration. They must match.',
          'Descriptions that are too vague, such as “parts”. Write enough to determine the classification.',
          'Finding out at booking that a certification is required. Check market-entry rules before production starts.',
        ]),
        p(
          'If you are unsure what a product needs, send us the description, material, use and destination and we will check it with you.',
        ),
      ),
    },
  },
  {
    slug: 'fob-cif-ddp-explained',
    category: 'insights',
    date: [2026, 10, 27],
    zh: {
      title: 'FOB、CIF、DDP 怎么选',
      summary:
        '三个最常用的贸易术语，差别在于谁订舱、谁付运费、风险在哪里转移。',
      content: html(
        p(
          '报价单上的 FOB、CIF、DDP 不只是价格口径，它们规定了买卖双方各自负责哪一段运输、承担哪些费用，以及货物风险在什么时候转移。',
        ),
        h2('三个术语的区别'),
        ul([
          'FOB（装运港船上交货）：卖方负责把货装上船并办理出口清关；海运费和保险由买方承担。风险在货物装上船时转移给买方。',
          'CIF（成本加保险费加运费）：卖方负责订舱、支付到目的港的运费并投保；风险同样在装运港装上船时转移。',
          'DDP（完税后交货）：卖方负责把货送到买方指定地点，并承担进口清关和关税。卖方责任最重。',
        ]),
        h2('怎么选'),
        ul([
          '买方有自己的货代、想自己控制运费：用 FOB。',
          '买方希望卖方把运输安排好、自己只管目的港提货：用 CIF。',
          '买方是没有进口经验的小客户，想要到门价格：用 DDP，但卖方要先确认自己能处理目的国的清关和税费。',
        ]),
        p(
          '需要注意：FOB 和 CIF 是为海运和内河运输设计的。集装箱货物通常在装船前就交给了承运人，这种情况下 FCA、CIP 往往更贴合实际操作。',
        ),
      ),
    },
    en: {
      title: 'FOB, CIF or DDP: how to choose',
      summary:
        'The three most used trade terms differ in who books the freight, who pays for it and where risk passes.',
      content: html(
        p(
          'FOB, CIF and DDP on a quotation are more than price bases. They define which leg of the journey each party arranges, which costs each bears and when the risk in the goods passes.',
        ),
        h2('How they differ'),
        ul([
          'FOB (Free On Board): the seller loads the goods on board and clears them for export; the buyer pays ocean freight and insurance. Risk passes when the goods are on board.',
          'CIF (Cost, Insurance and Freight): the seller books and pays freight to the destination port and insures the goods; risk still passes when the goods are on board at origin.',
          'DDP (Delivered Duty Paid): the seller delivers to the named place and bears import clearance and duties. This is the heaviest obligation for the seller.',
        ]),
        h2('Choosing'),
        ul([
          'The buyer has a forwarder and wants to control freight: FOB.',
          'The buyer wants transport arranged and will only collect at destination: CIF.',
          'A small buyer without import experience who wants a door price: DDP, provided the seller can handle clearance and taxes in the destination country.',
        ]),
        p(
          'Note that FOB and CIF are meant for sea and inland waterway transport. Containerized goods are usually handed to the carrier before loading, where FCA or CIP often match the actual handover better.',
        ),
      ),
    },
  },
  {
    slug: 'lcl-or-fcl',
    category: 'insights',
    date: [2026, 9, 15],
    zh: {
      title: '拼箱还是整柜：按体积算一算',
      summary:
        '货不多时拼箱更省，接近半柜就该比较整柜价。附常用柜型的参考容积。',
      content: html(
        p(
          '海运出货的第一个决定是拼箱（LCL）还是整柜（FCL）。拼箱按体积或重量计费，和别人共用一个集装箱；整柜是包下一整个箱子，按箱计费。',
        ),
        h2('常用柜型的参考容积'),
        ul([
          '20 尺普柜：内容积约 33 立方米，实际可装约 25–28 立方米。',
          '40 尺普柜：内容积约 67 立方米，实际可装约 55–58 立方米。',
          '40 尺高柜：内容积约 76 立方米，实际可装约 65–68 立方米。',
        ]),
        p('实际装载量取决于纸箱尺寸和码放方式，上面是常见的经验值。'),
        h2('怎么判断'),
        ul([
          '货量明显小于半个 20 尺柜：拼箱通常更划算。',
          '货量接近或超过半柜：把拼箱总价和整柜价都算出来比较，整柜往往已经不贵。',
          '货物怕压、怕混装、对时效敏感：即使没装满，也可以考虑整柜。',
        ]),
        h2('拼箱要多留的时间'),
        p(
          '拼箱需要在起运港集货、在目的港拆箱分拨，两头通常各多出几天。交期紧的订单要把这段时间算进去。',
        ),
      ),
    },
    en: {
      title: 'LCL or FCL: do the volume maths',
      summary:
        'LCL saves money on small volumes; near half a container, compare with the FCL rate. With reference capacities for common container sizes.',
      content: html(
        p(
          'The first decision in ocean freight is LCL or FCL. LCL is charged by volume or weight and shares a container with other cargo; FCL books the whole container at a per-box rate.',
        ),
        h2('Reference capacities'),
        ul([
          '20-foot standard: about 33 cbm internal, roughly 25–28 cbm loadable.',
          '40-foot standard: about 67 cbm internal, roughly 55–58 cbm loadable.',
          '40-foot high cube: about 76 cbm internal, roughly 65–68 cbm loadable.',
        ]),
        p(
          'Actual loading depends on carton sizes and stacking. The figures above are common rules of thumb.',
        ),
        h2('How to decide'),
        ul([
          'Well under half a 20-foot container: LCL is usually cheaper.',
          'Close to or over half a container: price both; FCL is often already competitive.',
          'Fragile goods, goods that should not be mixed, or tight deadlines: consider FCL even if it is not full.',
        ]),
        h2('Extra time for LCL'),
        p(
          'LCL cargo is consolidated at origin and deconsolidated at destination, which typically adds a few days at each end. Build that into tight schedules.',
        ),
      ),
    },
  },
  {
    slug: 'pre-shipment-inspection',
    category: 'insights',
    date: [2026, 8, 6],
    zh: {
      title: '出货前验货，到底验什么',
      summary:
        '数量、外观、功能、包装、唛头，五项查完再放行。问题留在工厂解决，成本最低。',
      content: html(
        p(
          '货一旦装柜离港，再发现问题，处理成本会高出很多。出货前验货的目的，是把问题留在工厂解决。',
        ),
        h2('三个时间点'),
        ul([
          '生产前：核对原材料、配件和样品是否与确认的一致。',
          '生产中：完成一部分时抽查，尽早发现批量性问题。',
          '出货前：大货完成、包装完毕后，按抽样标准检查。',
        ]),
        h2('出货前检查的五项'),
        ol([
          '数量：成品数、箱数与订单是否一致。',
          '外观与做工：对照确认样，按约定的缺陷分级判定。',
          '功能与尺寸：通电、组装、承重等按品类做对应测试。',
          '包装：内外包装、防护、说明书和配件是否齐全。',
          '唛头与标签：箱唛、条码、产地标识是否正确。',
        ]),
        p(
          '抽多少、允许多少不良，通常按 AQL 抽样标准事先在合同里约定。标准定清楚，验货结论才有依据。',
        ),
      ),
    },
    en: {
      title: 'What a pre-shipment inspection actually checks',
      summary:
        'Quantity, workmanship, function, packaging and marks. The factory is the cheapest place to fix a problem.',
      content: html(
        p(
          'Once goods are loaded and have sailed, problems cost far more to resolve. A pre-shipment inspection keeps those problems at the factory.',
        ),
        h2('Three points in time'),
        ul([
          'Before production: materials, components and samples match what was approved.',
          'During production: spot checks on early output to catch batch-wide defects.',
          'Before shipment: once goods are finished and packed, inspected to a sampling standard.',
        ]),
        h2('Five checks before shipment'),
        ol([
          'Quantity: finished units and carton count against the order.',
          'Appearance and workmanship: against the approved sample, graded by agreed defect classes.',
          'Function and dimensions: power-on, assembly, load and other tests by category.',
          'Packaging: inner and outer packing, protection, manuals and accessories.',
          'Marks and labels: shipping marks, barcodes and origin marking.',
        ]),
        p(
          'Sample size and acceptable defect levels are normally agreed in the contract using an AQL sampling standard. A clear standard is what gives the inspection result its weight.',
        ),
      ),
    },
  },

  // ---------------- 公司动态 ----------------
  {
    slug: 'website-launch',
    category: 'news',
    date: [2026, 12, 1],
    zh: {
      title: '星芸启官网上线',
      summary: '新官网支持中英文，可以在线了解业务、查看案例并提交询价。',
      content: html(
        p(
          '星芸启的新官网今天上线。我们希望客户在联系我们之前，就能把“我们做什么、怎么做”看清楚。',
        ),
        h2('网站上有什么'),
        ul([
          '业务：本地贸易、跨境进出口、报关与物流、采购代理四项业务的说明。',
          '方案：一单货从需求沟通到交付结算的四个步骤。',
          '案例：按品类和路线整理的合作案例。',
          '动态：公司消息和贸易实务文章。',
        ]),
        p(
          '网站提供中文和英文两个版本，右上角可以切换。有采购或出货需求，可以直接在联系页面留言。',
        ),
      ),
    },
    en: {
      title: 'The XINGYUNQI website is live',
      summary:
        'The new site is available in Chinese and English: learn what we do, browse cases and send an enquiry.',
      content: html(
        p(
          'Our new website launches today. We want clients to see clearly what we do and how we work before they get in touch.',
        ),
        h2('What is on the site'),
        ul([
          'Business: local trade, cross-border trade, customs and logistics, and sourcing.',
          'Process: the four steps of a shipment, from brief to delivery.',
          'Cases: work organized by product and route.',
          'News: company updates and practical trade articles.',
        ]),
        p(
          'The site is available in Chinese and English; switch from the top-right corner. For sourcing or shipping needs, leave a message on the contact page.',
        ),
      ),
    },
  },
  {
    slug: 'how-to-send-an-enquiry',
    category: 'news',
    date: [2026, 11, 5],
    zh: {
      title: '怎样写一份我们能马上报价的询价',
      summary: '说清品类、数量、目的地和交期四件事，报价会快很多。',
      content: html(
        p(
          '很多询价需要来回确认好几轮才能报价。把下面几项一次说清，可以省掉这些来回。',
        ),
        h2('请尽量提供'),
        ol([
          '品类与规格：品名、材质、尺寸，有图片或参考链接更好。',
          '数量：首单数量，以及预计的后续用量。',
          '目的地：国家和城市；如果要送到门，请给出邮编。',
          '交期：希望的到货时间，或者最晚的出货时间。',
          '特殊要求：认证、包装、贴标、验货标准等。',
        ]),
        h2('还没想清楚也没关系'),
        p(
          '如果只有一个大概的想法，也可以先告诉我们用途和预算范围，我们会给出几种可行的做法供你比较。',
        ),
      ),
    },
    en: {
      title: 'How to write an enquiry we can quote right away',
      summary:
        'Tell us the product, quantity, destination and timeline, and the quote comes back much faster.',
      content: html(
        p(
          'Many enquiries need several rounds of questions before we can quote. Covering the points below up front removes most of that back-and-forth.',
        ),
        h2('Please include'),
        ol([
          'Product and specification: name, material and size; photos or reference links help.',
          'Quantity: first order, and expected ongoing volume.',
          'Destination: country and city; a postcode if you need door delivery.',
          'Timeline: when you need the goods, or the latest ship date.',
          'Special requirements: certifications, packaging, labelling, inspection standard.',
        ]),
        h2('Not sure yet? That is fine'),
        p(
          'If you only have a rough idea, tell us the use and a budget range and we will suggest a few workable options to compare.',
        ),
      ),
    },
  },
  {
    slug: 'holiday-shipping-reminder',
    category: 'news',
    date: [2026, 10, 12],
    zh: {
      title: '年底出货提醒：把时间往前排',
      summary:
        '年底和春节前是出货高峰，工厂排期和舱位都会紧张，建议提前确认计划。',
      content: html(
        p(
          '每年年底到春节前，都是出货最集中的时段。工厂要赶在放假前交货，舱位和拖车也随之紧张。',
        ),
        h2('建议这样安排'),
        ul([
          '尽早确认订单：把工厂的生产周期和节前停工时间算进去。',
          '提前订舱：旺季舱位紧张，临近开船再订容易订不到。',
          '预留验货时间：不要因为赶船期而省掉验货。',
          '确认节后计划：工厂节后复工需要时间，节后首批货的交期要留有余地。',
        ]),
        p('如果你有计划在节前出货的订单，欢迎尽早和我们确认时间表。'),
      ),
    },
    en: {
      title: 'Year-end shipping: plan earlier than usual',
      summary:
        'Year-end and the run-up to Chinese New Year are peak season. Factory schedules and vessel space tighten, so confirm plans early.',
      content: html(
        p(
          'The weeks from year-end to Chinese New Year are the busiest of the shipping calendar. Factories rush to deliver before the holiday, and vessel space and trucking tighten with them.',
        ),
        h2('What we suggest'),
        ul([
          'Confirm orders early: allow for production lead time and the pre-holiday shutdown.',
          'Book space ahead: space is tight in peak season and late bookings often miss out.',
          'Keep time for inspection: do not skip it to catch a sailing.',
          'Plan for after the holiday: factories take time to restart, so leave margin on the first post-holiday orders.',
        ]),
        p(
          'If you have orders that need to ship before the holiday, check the timetable with us as early as you can.',
        ),
      ),
    },
  },
  {
    slug: 'inspection-checklist-draft',
    category: 'news',
    date: [2026, 12, 6],
    published: false,
    zh: {
      title: '我们整理了一份出货前检查表',
      summary: '（草稿，未发布）把常用的检查项整理成一页，供客户下单时参考。',
      content: html(p('草稿：正文待补充。')),
    },
    en: {
      title: 'A one-page pre-shipment checklist',
      summary:
        '(Draft, unpublished) Common checks on one page for clients to use when ordering.',
      content: html(p('Draft: body to be written.')),
    },
  },

  // ---------------- 案例（虚构场景，客户匿名） ----------------
  {
    slug: 'case-home-storage-trial-order',
    category: 'cases',
    date: [2026, 11, 24],
    zh: {
      title: '家居收纳用品：从小批量试单到稳定补货',
      summary:
        '家居收纳 · 华南 → 东南亚 · 先用拼箱走通流程，三个月后转为整柜。',
      content: html(
        h2('背景'),
        p(
          '客户是一家做家居收纳的线上卖家，想把几款卖得好的产品放到东南亚市场试销，但没有出口经验，也不想一开始就压太多库存。',
        ),
        h2('我们做了什么'),
        ul([
          '首单只选了三款产品，按拼箱出货，把报关、订舱、目的港清关的流程完整走了一遍。',
          '出货前做了一次全检，发现一款产品的外箱强度不够，改用加厚纸箱后再发运。',
          '根据首单的实际到货时间，和客户一起定下补货节奏。',
        ]),
        h2('结果'),
        p(
          '试销的三款里有两款动销稳定。第三个月起，客户改为每月一个整柜补货，单件运费比拼箱时明显下降。',
        ),
      ),
    },
    en: {
      title: 'Home storage: from a trial order to steady replenishment',
      summary:
        'Home storage · South China → Southeast Asia · proved the process with LCL, moved to full containers after three months.',
      content: html(
        h2('Background'),
        p(
          'The client sells home-storage products online and wanted to test a few best-sellers in Southeast Asia, without export experience and without committing much stock up front.',
        ),
        h2('What we did'),
        ul([
          'Limited the first order to three products shipped LCL, running customs, booking and destination clearance end to end.',
          'Ran a full inspection before shipment, found one carton spec too weak, and switched to a heavier carton before dispatch.',
          'Used the actual transit time of the first order to set a replenishment rhythm with the client.',
        ]),
        h2('Result'),
        p(
          'Two of the three products sold steadily. From the third month the client moved to one full container a month, with a clearly lower freight cost per unit than under LCL.',
        ),
      ),
    },
  },
  {
    slug: 'case-small-appliances-fcl',
    category: 'cases',
    date: [2026, 10, 20],
    zh: {
      title: '小家电：赶在旺季前把整柜送到',
      summary:
        '小家电 · 华东 → 中东 · 生产、认证、订舱并行推进，赶上了客户的促销档期。',
      content: html(
        h2('背景'),
        p(
          '客户要在促销季前把一批小家电送到中东，留给我们的时间比常规周期短了大约两周。难点在于目的国对电器有准入认证要求。',
        ),
        h2('我们做了什么'),
        ul([
          '下单当天就确认了认证所需的资料清单，生产和认证同步进行，没有等大货完成再办。',
          '提前两周订舱，并准备了备选船期。',
          '出货前按约定的抽样标准验货，同时核对了插头规格和说明书语言。',
        ]),
        h2('结果'),
        p(
          '货物在促销开始前到达客户仓库。客户随后把下一季的订单也交给我们跟进。',
        ),
      ),
    },
    en: {
      title: 'Small appliances: a full container delivered before peak season',
      summary:
        'Small appliances · East China → Middle East · production, certification and booking run in parallel to make the promotion date.',
      content: html(
        h2('Background'),
        p(
          'The client needed a batch of small appliances in the Middle East before a promotion, with about two weeks less than the usual cycle. The destination also requires certification for electrical goods.',
        ),
        h2('What we did'),
        ul([
          'Confirmed the certification document list on the day of the order and ran certification alongside production.',
          'Booked space two weeks ahead and lined up a back-up sailing.',
          'Inspected before shipment to the agreed sampling standard, and checked plug type and manual language.',
        ]),
        h2('Result'),
        p(
          'The goods reached the client warehouse before the promotion started. The client has since placed the next season with us as well.',
        ),
      ),
    },
  },
  {
    slug: 'case-outdoor-gear-sourcing',
    category: 'cases',
    date: [2026, 9, 9],
    zh: {
      title: '户外用品：海外买家的一站式代采',
      summary:
        '户外用品 · 多家工厂 → 欧洲 · 买家只对接一个团队，五家供应商的货合并出运。',
      content: html(
        h2('背景'),
        p(
          '一位欧洲买家想采购一系列户外用品，涉及五家不同的工厂。他以前分别和每家工厂沟通，时差、付款、验货标准都不统一，管理成本很高。',
        ),
        h2('我们做了什么'),
        ul([
          '由我们统一对接五家工厂，买家只需要和一个联系人沟通。',
          '把验货标准写成一份文件，五家工厂按同一标准执行。',
          '各家工厂的货先集中到一个仓库，核对无误后合并成一个整柜发运。',
        ]),
        h2('结果'),
        p(
          '买家收到的是一个柜、一套单证、一份验货报告。后续的补货订单沿用了同样的做法。',
        ),
      ),
    },
    en: {
      title: 'Outdoor gear: one-stop sourcing for an overseas buyer',
      summary:
        'Outdoor gear · several factories → Europe · the buyer deals with one team, goods from five suppliers ship together.',
      content: html(
        h2('Background'),
        p(
          'A European buyer wanted a range of outdoor products from five different factories. Dealing with each separately meant different time zones, payment terms and inspection standards, and a heavy management load.',
        ),
        h2('What we did'),
        ul([
          'Took over communication with all five factories, leaving the buyer a single contact.',
          'Wrote one inspection standard and applied it to all five.',
          'Consolidated the goods in one warehouse, checked them, and shipped a single full container.',
        ]),
        h2('Result'),
        p(
          'The buyer received one container, one set of documents and one inspection report. Later replenishment orders followed the same approach.',
        ),
      ),
    },
  },
  {
    slug: 'case-restaurant-packaging-local',
    category: 'cases',
    date: [2026, 8, 18],
    zh: {
      title: '餐饮连锁：包材的本地集中采购',
      summary:
        '餐饮包材 · 本地采购与配送 · 把分散在各门店的采购收拢到一处，按周配送。',
      content: html(
        h2('背景'),
        p(
          '一家本地餐饮连锁的各门店各自采购打包盒、纸袋和杯具，规格不统一，价格也有高有低。',
        ),
        h2('我们做了什么'),
        ul([
          '梳理了各门店实际在用的规格，合并成一份统一的包材清单。',
          '按合并后的用量重新询价，选定了两家本地供应商。',
          '改为由我们按周集中配送到各门店，门店不再单独下单。',
        ]),
        h2('结果'),
        p(
          '包材规格统一后，门店的出品更一致；采购由总部一处管理，对账也简单了很多。',
        ),
      ),
    },
    en: {
      title: 'Restaurant chain: consolidated local packaging supply',
      summary:
        'Food packaging · local sourcing and delivery · purchasing pulled together from individual outlets, delivered weekly.',
      content: html(
        h2('Background'),
        p(
          'Outlets of a local restaurant chain each bought their own takeaway boxes, bags and cups, with inconsistent specifications and uneven prices.',
        ),
        h2('What we did'),
        ul([
          'Mapped the specifications actually in use and merged them into one packaging list.',
          'Re-quoted on the combined volume and selected two local suppliers.',
          'Switched to weekly consolidated delivery to each outlet, replacing separate outlet orders.',
        ]),
        h2('Result'),
        p(
          'With unified specifications the outlets present more consistently, and purchasing is managed in one place, which makes reconciliation far simpler.',
        ),
      ),
    },
  },
  {
    slug: 'case-pet-supplies-consolidation',
    category: 'cases',
    date: [2026, 7, 14],
    zh: {
      title: '宠物用品：多供应商集货拼箱',
      summary: '宠物用品 · 多地供应商 → 北美 · 小批量多品类，集货后一次发运。',
      content: html(
        h2('背景'),
        p(
          '客户经营一家宠物用品独立站，品类多、单款数量少，货来自不同地区的多家供应商。分开发运的话，每一票都要单独报关和订舱。',
        ),
        h2('我们做了什么'),
        ul([
          '约定每月一次集货日，各供应商在此之前把货送到指定仓库。',
          '到仓后逐一清点、抽检，并按客户的入仓要求重新贴标。',
          '合并成一票拼箱出运，一次报关。',
        ]),
        h2('结果'),
        p(
          '客户每月只需要处理一票货，单证和费用都清晰了；新品可以随当月的集货一起发出，上新速度也快了。',
        ),
      ),
    },
    en: {
      title: 'Pet supplies: consolidating several suppliers into one shipment',
      summary:
        'Pet supplies · suppliers in several regions → North America · many products in small quantities, consolidated and shipped once.',
      content: html(
        h2('Background'),
        p(
          'The client runs an independent pet-supplies store with many products in small quantities, sourced from suppliers in different regions. Shipped separately, each would need its own declaration and booking.',
        ),
        h2('What we did'),
        ul([
          'Set a monthly consolidation date, with suppliers delivering to one warehouse beforehand.',
          'Counted and sample-checked goods on arrival and relabelled them to the client warehouse requirements.',
          'Shipped everything as a single LCL consignment under one declaration.',
        ]),
        h2('Result'),
        p(
          'The client now handles one shipment a month with clear documents and costs, and new products go out with the monthly consolidation, which speeds up launches.',
        ),
      ),
    },
  },
];
