// Pinterest's official Save widget; independent of book purchase links.
// IDs are strings: Pinterest IDs exceed JavaScript's safe integer range.
(() => {
  'use strict';
  if (!location.pathname.startsWith('/books/') ||
      /^\/books\/privacy-policy(?:\/|$)/.test(location.pathname) ||
      window.booksPinterestSaveLoaded) return;
  window.booksPinterestSaveLoaded = true;

  // Exact CDN image paths, scoped to the corresponding book.
  // See scripts/PINTEREST_SAVE.md for the source and verification procedure.
  const pinIdsByBook = {
    "reverse-engineering-with-rea": {
      "78/be/da/78beda30c57fc5221b9d92e39737b745.jpg": "729512839687739463",
      "c5/b7/d4/c5b7d46be76df483786d13ddf4276a7b.jpg": "729512839687739481",
      "e2/78/77/e27877c8d29f7bdfd3c6bb5ab614adf6.jpg": "729512839687739483",
      "df/d9/62/dfd96202f46672aaa36dc16a457c95ba.jpg": "729512839687739474",
      "c7/c9/d9/c7c9d949ab05325ae8c0da57e5789b2d.jpg": "729512839687739470",
      "14/d1/11/14d111cbba32449d07838eb408c648ce.jpg": "729512839687739477",
      "37/d7/70/37d77054c48a356d7ba47477fbe7a9be.jpg": "729512839687739488"
    },
    "let-karma-handle-it": {
      "2e/71/6e/2e716e053494913e275243dfbc757e7b.jpg": "729512839688488061",
      "2b/3f/9f/2b3f9f819c066b4ad0ef900c252eb174.jpg": "729512839688488066",
      "c7/e2/2e/c7e22ea1929b1bc08facf238a26dab90.jpg": "729512839688488075",
      "fe/33/17/fe3317b37f3428e7f7cdf08fe049f870.jpg": "729512839688488086",
      "75/55/a5/7555a55d27f7ffa93058150775f628aa.jpg": "729512839688488091",
      "dc/41/db/dc41db9a2920be112fbadfcc3e6ba322.jpg": "729512839688488097",
      "3f/43/6d/3f436d5f2fe0cca95c5bed05038dda19.jpg": "729512839688488105",
      "85/17/ca/8517ca17a5eae746931db9a93a94712f.jpg": "729512839688488113",
      "a4/ab/aa/a4abaace49a8ccda6f5684113a9529ce.jpg": "729512839688488117",
      "b5/13/45/b513456c745452055a70859a205d882e.jpg": "729512839688488126"
    },
    "xauusd-scalping": {
      "4a/2a/32/4a2a32ccf3d54d02308e5a8115870fa5.jpg": "729512839688840320",
      "98/ec/9f/98ec9f063009a68af3c0479774290818.jpg": "729512839688840324",
      "d3/a2/b0/d3a2b0d675e2eaa59873c30cc134c550.jpg": "729512839688840339",
      "6e/a5/e5/6ea5e57cd6e0a8f4dc2d9997792fa8e2.jpg": "729512839688840350",
      "b9/5f/c9/b95fc9fa747babee0c702dfeecec41ee.jpg": "729512839688840358",
      "cd/eb/1f/cdeb1feb13d18f8ea1c44d55d4654d87.jpg": "729512839688840372",
      "d0/e5/c1/d0e5c1f6ba72a3a663f1ef0c388dccfa.jpg": "729512839688840393",
      "93/5f/88/935f889fd62674ba0c7dc93db1cb84af.jpg": "729512839688840401",
      "50/43/20/504320e3112afa8776aeb3bb477dfa32.jpg": "729512839688840408",
      "dc/cc/8b/dccc8bdcf633f8e1c096c4f5d51ec747.jpg": "729512839688840411",
      "f2/09/91/f209915625e1ae86b56d7e5bd8b2bedf.jpg": "729512839688840415",
      "08/09/e1/0809e18ed9844f9788d7a8bf5b0db053.jpg": "729512839688840419",
      "03/b5/24/03b524f81a8091b583563345440d9a55.jpg": "729512839688840421",
      "88/44/40/884440783f56d09287fd4435137073ff.jpg": "729512839688840431",
      "ab/e9/cd/abe9cd64853df387ec4a0308a5f2a518.jpg": "729512839688840434",
      "43/b9/04/43b904322e7e97895c1820ac389f79e5.jpg": "729512839688840438",
      "1c/fc/ae/1cfcae08be35380bedffcf3a92b506ef.jpg": "729512839688840450",
      "64/1a/c2/641ac2ae369219eac6ebb69cc6a5ebea.jpg": "729512839688840458",
      "c5/34/71/c534710350fe7ddfd0168be540bb1ee9.jpg": "729512839688840461"
    },
    "the-wyckoff-method": {
      "b2/9d/94/b29d944e483c78a66aefd6b23ad011f3.jpg": "729512839688784826",
      "0d/d9/35/0dd935c4c6bb9f57aa232f5e8488554d.jpg": "729512839688784837",
      "2e/53/93/2e539369c981ef1ada8a423e31af9d9c.jpg": "729512839688784870",
      "c7/2b/53/c72b5352ec26ccb72c15e8e855354e43.jpg": "729512839688785248",
      "2b/6f/98/2b6f985fb403362d02d85b982ca7b448.jpg": "729512839688785050",
      "1e/7f/ef/1e7fef659252691142639778be97aa67.jpg": "729512839688785053",
      "6b/ed/96/6bed968c64a82ad228a22b3c60604580.jpg": "729512839688785167",
      "5f/6d/28/5f6d28ff8b6a0af0a6e256c676a20c34.jpg": "729512839688785186",
      "ee/1b/ab/ee1babf459bf7dd0cee3b0df6207ee57.jpg": "729512839688785233",
      "73/65/9a/73659a4b6a792839c4d5e6e99853b78d.jpg": "729512839688785243"
    },
    "ict-silver-bullet": {
      "a5/a7/6c/a5a76cf028b83eb68b6ddd75b5f35776.jpg": "729512839688567878",
      "23/eb/6c/23eb6c63f9832c562a60c96b23dcb3ac.jpg": "729512839688567888",
      "fd/cf/75/fdcf75548a2d6454aea2ba6fc1489db0.jpg": "729512839688567895",
      "45/5d/fd/455dfd24b11ab7a8585b2267e5e1416b.jpg": "729512839688567908",
      "fb/9f/e7/fb9fe7f5b725b0f4278e01cd74965ed8.jpg": "729512839688567914",
      "25/7a/fe/257afe4a6441237472352991b83daa2b.jpg": "729512839688567902",
      "42/a3/4f/42a34f6f6b8ce4b3cdba6016a9d683ab.jpg": "729512839688567919",
      "e8/b0/dd/e8b0ddbcf661ed4bbcdc5d432e583a64.jpg": "729512839688567900",
      "3f/ea/e5/3feae5f7b1dfa192bb34f142bbed2d37.jpg": "729512839688567931"
    },
    "mastering-fibonacci-trading": {
      "30/b1/49/30b1499b3cb45ccc05777ad3924f031a.jpg": "729512839688820687",
      "e4/49/9f/e4499f2f4376ea62daeb4d653317ded9.jpg": "729512839688820772",
      "e5/6e/af/e56eaf5272b17448c0841603c4fb756a.jpg": "729512839688820140",
      "2d/cc/c5/2dccc5a4bba7b8986aafd5fa812ac986.jpg": "729512839688820120",
      "a3/71/61/a371611e491cdd338e1370769148d259.jpg": "729512839688820759",
      "5e/2a/eb/5e2aeb20d313a46f4180dcfc8ff88808.jpg": "729512839688820133",
      "cb/23/3d/cb233df36a2f56c7441318fdd0d12e8d.jpg": "729512839688820785",
      "0e/e0/73/0ee073114b61bb30743f3f3fdcc7dcea.jpg": "729512839688820802",
      "93/73/20/93732024433bbed9d626dbde5e4e60f1.jpg": "729512839688820817",
      "38/9a/26/389a26236d57028298da8853c75c1980.jpg": "729512839688820698"
    },
    "footprint-charts": {
      "af/ce/79/afce791a80c909a1263fb48927572d40.jpg": "729512839688513198",
      "52/10/94/521094297bd24afe94638d82afaa2918.jpg": "729512839688513208",
      "6b/79/ae/6b79aef5d203e38dbaa43bb307f4d2be.jpg": "729512839688513217",
      "fe/b2/b0/feb2b0e566e1886f98c9bd2aca579dac.jpg": "729512839688513221"
    },
    "fair-value-gaps": {
      "b1/c0/e8/b1c0e8f64786aa2d1036af8f5af30d12.jpg": "729512839688535047",
      "67/c2/98/67c298f86347d94ce858411846d048d3.jpg": "729512839688535054",
      "c5/87/8c/c5878cd40e104f58b25ab78108d9cf67.jpg": "729512839688535062",
      "2d/cf/1f/2dcf1fd61bae632ba604d89b7ec1d963.jpg": "729512839688535071",
      "40/06/64/4006642258585249d6df3d7259a0faa6.jpg": "729512839688535080",
      "d8/a7/b4/d8a7b4019cf4eee126e330d6e6c74f4f.jpg": "729512839688535084",
      "6c/3c/85/6c3c8500034e4940d1526f5a8e7eba92.jpg": "729512839688535090",
      "84/27/64/842764c02be63f36db4c1e43e903bcbd.jpg": "729512839688535097",
      "3f/1c/4d/3f1c4dab96e9f6762aafc82d7f6bee18.jpg": "729512839688535109",
      "f7/ce/18/f7ce18c603391e762753a7e16e84200b.jpg": "729512839688535119"
    },
    "espana-ante-el-calor": {
      "06/58/76/0658761fb2c1abaf39864f30e073053b.jpg": "729512839688124984",
      "4f/a4/de/4fa4def5b0089f7b53c30af99ed8c359.jpg": "729512839688125006",
      "a8/c6/5d/a8c65dd2f428d902299feefd0b6d8aa5.jpg": "729512839688125031",
      "92/34/3b/92343bf066601328bf6df49a65583955.jpg": "729512839688125049",
      "55/c8/49/55c8497d532f875a7f6444d00107dd5e.jpg": "729512839688125070"
    },
    "options-trading-from-zero": {
      "90/c0/30/90c0302cbf9717acb1b205a23b759b25.jpg": "729512839687766327",
      "bf/d1/f8/bfd1f85c0bd33dd0898bdb2fcee9346b.jpg": "729512839687766329",
      "6f/02/23/6f02239b801d96328c1384bf40454bc8.jpg": "729512839687766332",
      "7d/27/c3/7d27c3da86a175b4445ad5fe55ae0601.jpg": "729512839687766337",
      "ce/d6/94/ced694bceb3753829dca376caec69f27.jpg": "729512839687766339",
      "11/f2/4a/11f24a7a0b819d655b4b8747154efd7b.jpg": "729512839687766341",
      "3a/02/33/3a02333803db1509ca3a099cafb36230.jpg": "729512839687766345",
      "ca/f1/08/caf108798e131cff526cb0d16a57777d.jpg": "729512839687766346",
      "c3/c8/ff/c3c8ff3c719a39f2b2e95c27fa143a9a.jpg": "729512839687766350",
      "ce/44/8f/ce448fbcf70e96b2082fbc6bfdc4a0b9.jpg": "729512839687766351",
      "20/dc/a8/20dca86641bf4a65e3eded54e2d39269.jpg": "729512839687766354"
    },
    "confluence-trading": {
      "79/ba/ef/79baefa008e94b557ff615ae88a6a034.jpg": "729512839688515529",
      "ad/26/76/ad2676d33f67bdfadd06d0747c46ab69.jpg": "729512839688515543",
      "7f/e2/07/7fe207bcc2031bce56fcaa9fd2527e7e.jpg": "729512839688515597",
      "50/c2/57/50c257fab87040d1ce21c7f56b59368d.jpg": "729512839688515612",
      "47/3d/8b/473d8b01b8b899ee7efff2839f789604.jpg": "729512839688515626",
      "0d/b2/ee/0db2eee41156eae9eec2cc7bfab6bb4f.jpg": "729512839688515686",
      "96/1a/74/961a7444eb590d9bd52e8ce7a0897e20.jpg": "729512839688515695",
      "f6/c6/ad/f6c6adc4426723bc4da67fd3b2885251.jpg": "729512839688515713",
      "98/76/9a/98769a62fb4d7b40ba7cb9d1d2dfe966.jpg": "729512839688515781",
      "64/a3/19/64a319a309d305b735d29d40ed05a3e1.jpg": "729512839688515833",
      "97/23/d8/9723d889a28a3c702cc45765427876c1.jpg": "729512839688515848",
      "82/b5/aa/82b5aacf2377716cc8a88dabd57469e6.jpg": "729512839688515863",
      "a7/72/16/a772169e7381fec9e69a4cd307b71d4c.jpg": "729512839688515874",
      "c3/02/d4/c302d4ffdacfb04dab055c59867567c5.jpg": "729512839688515879",
      "cd/3e/98/cd3e98228891cb3730ebc0e45ae25798.jpg": "729512839688515887",
      "05/11/1c/05111c7a5245a0bb7b2ddabb19e9c16f.jpg": "729512839688515896"
    },
    "machine-learning-notes": {
      "c4/6a/97/c46a9708f8badcdf7622123d3ff8a295.jpg": "729512839687941862",
      "30/7d/e3/307de35491d7aa4b181b3967f54b13c9.jpg": "729512839687941938",
      "cf/87/b3/cf87b370ae0287a77f394fddbc0054cf.jpg": "729512839687941928",
      "e4/23/a6/e423a6a8a8de7e17b77d78090adf30b4.jpg": "729512839687941889",
      "1d/9f/f1/1d9ff13545289a4920683d8ce4d36771.jpg": "729512839687941873"
    },
    "smart-money-concepts": {
      "cc/08/53/cc08534214e535eb503eb06ce36f1b21.jpg": "729512839688751865",
      "b8/bf/7c/b8bf7cd3e144b1c72a140c51e7684843.jpg": "729512839688751878",
      "88/59/a6/8859a6c74b488d5dd84a7464e695ee60.jpg": "729512839688751891",
      "22/46/c5/2246c58e54a6706592b7f12b9370375b.jpg": "729512839688751905",
      "55/58/9a/55589ab4473f5ad72830b9b43d3169d3.jpg": "729512839688751917",
      "79/92/c5/7992c591b31c4798f8746f2d615bfd15.jpg": "729512839688751932"
    },
    "sql-for-data-analysis": {
      "99/d6/8f/99d68f7c55c4abe89368dc8df02ab05b.jpg": "729512839688506609",
      "00/21/61/002161751f1965817206109a63c933b7.jpg": "729512839688506614",
      "88/8b/03/888b0386949ee882068f8e3b4d639322.jpg": "729512839688506620",
      "15/80/0a/15800a586d66915dae8e3233abbb09f0.jpg": "729512839688506624",
      "cd/0f/fe/cd0ffede696b5fc0c7808fd0df166207.jpg": "729512839688506626",
      "50/4b/f8/504bf8026a55fdb38ee05f4c3e1a2fb7.jpg": "729512839688506627",
      "5d/5d/d9/5d5dd91b0afdcc6f28ca812450dd4d04.jpg": "729512839688506629",
      "23/15/5d/23155d3677f733886a3454b19fbacc7f.jpg": "729512839688506636",
      "dc/5a/16/dc5a16a6ccfe9c6b32566762c69c405f.jpg": "729512839688506638",
      "8e/7d/46/8e7d46aa63308002148f8d4e1290bba7.jpg": "729512839688506643",
      "69/b1/bd/69b1bd4c94d0b2f8f03f17dae0af2ace.jpg": "729512839688506647",
      "c5/30/23/c53023223faf193efdd220c83860ea90.jpg": "729512839688506650",
      "4a/d3/84/4ad384b668cb1fb82beb7eb0784f1b19.jpg": "729512839688506657",
      "1c/d0/e9/1cd0e9969d20214eb5941252497b2ca7.jpg": "729512839688506661",
      "2e/2b/6f/2e2b6f55da1df9b9cd92e0659fa21a52.jpg": "729512839688509825",
      "0e/94/3c/0e943c708fad5e24443dd0718bf481c3.jpg": "729512839688509834",
      "e7/02/82/e70282aec72d9de69a7ea5a2102b1a73.jpg": "729512839688509852",
      "9d/dc/11/9ddc1148433ed45fce32b8be3b8e0f63.jpg": "729512839688509861",
      "89/99/ca/8999ca0c103f30d2a1d3eb730c2142a5.jpg": "729512839688509868",
      "90/40/e5/9040e526ffcb97314460f267e1c80c69.jpg": "729512839688509874",
      "f5/5f/34/f55f342db239cfe305419a84c2c01549.jpg": "729512839688509877",
      "2e/58/00/2e5800a73b5e05053338ac28bb5c5bfa.jpg": "729512839688509883",
      "b9/c5/d2/b9c5d26a7fe02a9f0b6da6fdd7c243f4.jpg": "729512839688509889",
      "d0/b8/c8/d0b8c80d4b0cfa5cbfd74c0926239ade.jpg": "729512839688509900"
    },
    "divergence-trading-from-zero": {
      "0b/dc/79/0bdc79339491809c411cb703de17c2c2.jpg": "729512839688686234",
      "5e/66/18/5e661894de2b70c3fd84f54643e0157c.jpg": "729512839688686250",
      "1d/5f/dc/1d5fdc1ce5da55b8a25dcd1c25dd3838.jpg": "729512839688686263",
      "69/bb/6c/69bb6cbde85b3b627eb96c9ae1debf51.jpg": "729512839688686218",
      "82/06/5e/82065e03c3eb50a035605c5879f39983.jpg": "729512839688686224",
      "24/b4/94/24b494156b18c69d22474326c2868a95.jpg": "729512839688686215",
      "69/95/fc/6995fcf5d474e28c0cb266b59dd91376.jpg": "729512839688686270",
      "05/45/dd/0545dda44da91627f374f74f43be2abd.jpg": "729512839688686275",
      "d4/2d/25/d42d255857771fa21c36164785cc9cd4.jpg": "729512839688686259",
      "bf/1a/d3/bf1ad3c6a57d93c5df73d1722434655d.jpg": "729512839688686242"
    },
    "inverse-fair-value-gaps-ifvg": {
      "43/7e/7d/437e7da5f6cce9d93b605d08c8ac4a82.jpg": "729512839688833174",
      "78/ed/6c/78ed6ccb296cd5358e53c1d63716dc8e.jpg": "729512839688833212",
      "67/eb/13/67eb13d4692420b3b31b8ee03cd12537.jpg": "729512839688833202",
      "5b/80/6e/5b806ebd4ac07752331024027ffff7d4.jpg": "729512839688833229",
      "b8/ab/32/b8ab32cea08a490ebfd4a35d420feee5.jpg": "729512839688832657",
      "a8/e8/97/a8e897d22f4769f44df662136dd53955.jpg": "729512839688833195",
      "74/d5/75/74d575042d738e7c86651e10ae994be9.jpg": "729512839688833223"
    },
    "machine-learning-evaluation-and-validation-notes": {
      "27/49/83/2749834709317aa456c53b2584746e38.jpg": "729512839687983423",
      "aa/68/0f/aa680f048a68bfadf5457763c43a842c.jpg": "729512839687983427",
      "de/24/11/de2411c85f0bcf54d5fffbdbaa101a35.jpg": "729512839687983432",
      "3f/ae/58/3fae581e635c47f56998aa13b12ac8ad.jpg": "729512839687983449",
      "8d/b5/7a/8db57a94bd7d145aeb6155e8b0548b9c.jpg": "729512839687983462"
    },
    "the-complete-visual-atlas-of-dog-body-language": {
      "b8/cf/c1/b8cfc1852b11477a65a8ab301041ff11.jpg": "729512839688029216",
      "12/c5/1e/12c51ebbecf3f0603f4d3518985d7c7b.jpg": "729512839688029226",
      "0b/ac/ba/0bacbaa90f227e4b50d6651bde56f05c.jpg": "729512839688029230",
      "a0/d1/48/a0d148eb9655cfda97b5d6edf1e7e916.jpg": "729512839688029243",
      "1a/7b/91/1a7b91ce9a5a45860dbb4c1a727bae49.jpg": "729512839688029247"
    },
    "ethics-in-the-age-of-artificial-intelligence": {
      "3b/74/be/3b74bea2b814225223660a21affb92b2.jpg": "729512839688055033",
      "f0/c4/98/f0c498302d1173c3f8cebe55819e1e1b.jpg": "729512839688055048",
      "45/9d/6b/459d6be4e143dc5bd2332c92580e9a5e.jpg": "729512839688055023",
      "02/d9/ae/02d9aefe30a1c9b4558357611ed8b185.jpg": "729512839688055007"
    }
  };

  function imageKey(image) {
    try {
      const url = new URL(image.currentSrc || image.src, location.href);
      if (url.protocol !== 'https:' || url.hostname !== 'i.pinimg.com') return '';
      const match = url.pathname.match(/^\/(?:\d+x(?:\d+)?|originals)\/([a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]{32}\.(?:jpe?g|png|webp))$/i);
      return match ? match[1].toLowerCase() : '';
    } catch (_) { return ''; }
  }

  function validId(value) {
    return typeof value === 'string' && /^\d{1,25}$/.test(value);
  }

  // A separate, keyboard-accessible action for mobile (hover is not supported).
  // The existing image link is never replaced or redirected.
  function addOriginalSaveButton(image, link, pinId) {
    const anchor = link || image;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'books-pinterest-save-button';
    button.textContent = 'Save on Pinterest';
    button.setAttribute('aria-label', 'Save original Pin on Pinterest' +
      (image.alt.trim() ? ': ' + image.alt.trim() : ''));
    button.addEventListener('click', () => {
      // Pinterest's documented repin helper, not pinOne (which creates a new Pin).
      if (typeof window.PinUtils?.repin === 'function') {
        try { window.PinUtils.repin(pinId); return; }
        catch (_) { /* The original Pin is a safe fallback. */ }
      }
      // If the widget is blocked/unavailable, let the visitor open the original
      // Pin and save it manually; never create a duplicate as a fallback.
      window.open('https://www.pinterest.com/pin/' + pinId + '/', '_blank', 'noopener,noreferrer');
    });

    // The older gallery uses image anchors as grid items. Wrap only those
    // anchors so the added button stays in the same cell, rather than making
    // the button a new grid item. Keep the anchor and its attributes intact.
    if (link?.classList.contains('book-image-gallery-link') &&
        link.parentElement?.classList.contains('book-image-gallery-grid')) {
      const cell = document.createElement('div');
      cell.className = 'books-pinterest-gallery-cell';
      link.before(cell);
      cell.append(link, button);
    } else {
      anchor.after(button);
    }
  }

  function init() {
    const images = document.querySelectorAll('img');
    if (!images.length) return;
    const canonical = document.querySelector('link[rel="canonical"]');
    const pageUrl = new URL(canonical?.href || location.href);
    pageUrl.hash = '';
    pageUrl.search = '';
    const bookSlug = location.pathname.match(/^\/books\/([^/]+)\/(?:index\.html)?$/)?.[1] ||
      location.pathname.match(/^\/books\/([^/]+)$/)?.[1];
    const knownPins = Object.hasOwn(pinIdsByBook, bookSlug) ? pinIdsByBook[bookSlug] : {};

    for (const image of images) {
      if (image.hasAttribute('data-pin-nopin') || image.hasAttribute('data-nopin')) continue;
      // Catalog covers should lead back to their individual book pages.
      // On book pages, retain a link back to the book rather than its media CDN.
      let destination = pageUrl.href;
      const link = image.closest('a[href]');
      if (link) {
        try {
          const target = new URL(link.href);
          if (target.origin === location.origin &&
              target.pathname.startsWith('/books/') &&
              target.pathname !== '/books/' &&
              target.pathname !== pageUrl.pathname &&
              !/\.(?:png|jpe?g|gif|webp|svg|pdf)$/i.test(target.pathname)) {
            target.hash = '';
            target.search = '';
            destination = target.href;
          }
        } catch (_) { /* Keep the current page as the destination. */ }
      }
      if (!image.hasAttribute('data-pin-url')) image.setAttribute('data-pin-url', destination);
      if (!image.hasAttribute('data-pin-description') && image.alt.trim()) {
        image.setAttribute('data-pin-description', image.alt.trim());
      }

      // Never infer a Pinterest ID from a CDN file name or image position.
      // Preserve explicitly curated IDs; assign only exact, scoped matches.
      const key = imageKey(image);
      const mappedId = Object.hasOwn(knownPins, key) ? knownPins[key] : '';
      const existingId = image.getAttribute('data-pin-id');
      if (existingId && (!validId(existingId) || (mappedId && existingId !== mappedId))) {
        // Conflicting/malformed data must be reviewed; do not repin it.
        image.removeAttribute('data-pin-id');
        continue;
      }
      const pinId = existingId || mappedId;
      if (validId(pinId)) {
        image.setAttribute('data-pin-id', pinId);
        addOriginalSaveButton(image, link, pinId);
      }
    }

    if (document.querySelector('script[src*="assets.pinterest.com/js/pinit.js"]')) return;
    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-pin-hover', 'true');
    script.setAttribute('data-pin-sticky', 'true');
    script.src = 'https://assets.pinterest.com/js/pinit.js';
    document.body.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

