import { type Address, parseUnits, zeroAddress } from 'viem'
import { beforeAll, describe, expect, it } from 'vitest'
import { routeGasEstimates } from '../../src'
import { type BinMap, HyperBrickRPool } from '../../src/tines'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})
const monadBinInfo = {
  pair: '0xf6BB23AEFE00fdF1a6f5178a0994d0d1582cDBF7',
  activeId: 8357370,
  binStep: 10,
  baseFactorBps: 5000,
  binsF: [
    {
      id: 8357370,
      reserveX: '123273832383205',
      reserveY: '50618',
      priceQ128x128: '9378365320401015060422035',
      nextForY: 8357369,
      nextForX: 0,
    },
    {
      id: 8357369,
      reserveX: '0',
      reserveY: '50571',
      priceQ128x128: '9368996324076938122299735',
      nextForY: 8357368,
      nextForX: 8357370,
    },
    {
      id: 8357368,
      reserveX: '0',
      reserveY: '50521',
      priceQ128x128: '9359636687389548573726009',
      nextForY: 8357367,
      nextForX: 8357369,
    },
    {
      id: 8357367,
      reserveX: '0',
      reserveY: '50470',
      priceQ128x128: '9350286400988560013712297',
      nextForY: 8357366,
      nextForX: 8357368,
    },
    {
      id: 8357366,
      reserveX: '0',
      reserveY: '50420',
      priceQ128x128: '9340945455533026986725571',
      nextForY: 8357365,
      nextForX: 8357367,
    },
    {
      id: 8357365,
      reserveX: '0',
      reserveY: '50370',
      priceQ128x128: '9331613841691335651074497',
      nextForY: 8357364,
      nextForX: 8357366,
    },
    {
      id: 8357364,
      reserveX: '0',
      reserveY: '50319',
      priceQ128x128: '9322291550141194456617879',
      nextForY: 8357363,
      nextForX: 8357365,
    },
    {
      id: 8357363,
      reserveX: '0',
      reserveY: '50269',
      priceQ128x128: '9312978571569624831786093',
      nextForY: 8357362,
      nextForX: 8357364,
    },
    {
      id: 8357362,
      reserveX: '0',
      reserveY: '50219',
      priceQ128x128: '9303674896672951879906187',
      nextForY: 8357361,
      nextForX: 8357363,
    },
    {
      id: 8357361,
      reserveX: '0',
      reserveY: '50169',
      priceQ128x128: '9294380516156795084821365',
      nextForY: 8357360,
      nextForX: 8357362,
    },
    {
      id: 8357360,
      reserveX: '0',
      reserveY: '50118',
      priceQ128x128: '9285095420736059025795570',
      nextForY: 8357359,
      nextForX: 8357361,
    },
    {
      id: 8357359,
      reserveX: '0',
      reserveY: '50068',
      priceQ128x128: '9275819601134924101693876',
      nextForY: 8357358,
      nextForX: 8357360,
    },
    {
      id: 8357358,
      reserveX: '0',
      reserveY: '50018',
      priceQ128x128: '9266553048086837264429446',
      nextForY: 8357357,
      nextForX: 8357359,
    },
    {
      id: 8357357,
      reserveX: '0',
      reserveY: '49968',
      priceQ128x128: '9257295752334502761667779',
      nextForY: 8357356,
      nextForX: 8357358,
    },
    {
      id: 8357356,
      reserveX: '0',
      reserveY: '49918',
      priceQ128x128: '9248047704629872888779000',
      nextForY: 8357355,
      nextForX: 8357357,
    },
    {
      id: 8357355,
      reserveX: '0',
      reserveY: '49869',
      priceQ128x128: '9238808895734138750028971',
      nextForY: 8357354,
      nextForX: 8357356,
    },
    {
      id: 8357354,
      reserveX: '0',
      reserveY: '49819',
      priceQ128x128: '9229579316417721028999971',
      nextForY: 8357353,
      nextForX: 8357355,
    },
    {
      id: 8357353,
      reserveX: '0',
      reserveY: '49769',
      priceQ128x128: '9220358957460260768231739',
      nextForY: 8357352,
      nextForX: 8357354,
    },
    {
      id: 8357352,
      reserveX: '0',
      reserveY: '49719',
      priceQ128x128: '9211147809650610158073665',
      nextForY: 8357351,
      nextForX: 8357353,
    },
    {
      id: 8357351,
      reserveX: '0',
      reserveY: '49670',
      priceQ128x128: '9201945863786823334738926',
      nextForY: 8357350,
      nextForX: 8357352,
    },
    {
      id: 8357350,
      reserveX: '0',
      reserveY: '49620',
      priceQ128x128: '9192753110676147187551375',
      nextForY: 8357349,
      nextForX: 8357351,
    },
    {
      id: 8357349,
      reserveX: '0',
      reserveY: '49570',
      priceQ128x128: '9183569541135012175375999',
      nextForY: 8357348,
      nextForX: 8357350,
    },
    {
      id: 8357348,
      reserveX: '0',
      reserveY: '49521',
      priceQ128x128: '9174395145989023152223775',
      nextForY: 8357347,
      nextForX: 8357349,
    },
    {
      id: 8357347,
      reserveX: '0',
      reserveY: '49471',
      priceQ128x128: '9165229916072950202021753',
      nextForY: 8357346,
      nextForX: 8357348,
    },
    {
      id: 8357346,
      reserveX: '0',
      reserveY: '8121595',
      priceQ128x128: '9156073842230719482539214',
      nextForY: 8357345,
      nextForX: 8357347,
    },
    {
      id: 8357345,
      reserveX: '0',
      reserveY: '6044471',
      priceQ128x128: '9146926915315404078460753',
      nextForY: 8357344,
      nextForX: 8357346,
    },
    {
      id: 8357344,
      reserveX: '0',
      reserveY: '2093442',
      priceQ128x128: '9137789126189214863597156',
      nextForY: 8357343,
      nextForX: 8357345,
    },
    {
      id: 8357343,
      reserveX: '0',
      reserveY: '2091564',
      priceQ128x128: '9128660465723491372224931',
      nextForY: 8357342,
      nextForX: 8357344,
    },
    {
      id: 8357342,
      reserveX: '0',
      reserveY: '2089689',
      priceQ128x128: '9119540924798692679545386',
      nextForY: 8357341,
      nextForX: 8357343,
    },
    {
      id: 8357341,
      reserveX: '0',
      reserveY: '2087815',
      priceQ128x128: '9110430494304388291254132',
      nextForY: 8357340,
      nextForX: 8357342,
    },
    {
      id: 8357340,
      reserveX: '0',
      reserveY: '2085943',
      priceQ128x128: '9101329165139249042211920',
      nextForY: 8357339,
      nextForX: 8357341,
    },
    {
      id: 8357339,
      reserveX: '0',
      reserveY: '2084073',
      priceQ128x128: '9092236928211038004207712',
      nextForY: 8357338,
      nextForX: 8357340,
    },
    {
      id: 8357338,
      reserveX: '0',
      reserveY: '2082205',
      priceQ128x128: '9083153774436601402804907',
      nextForY: 8357337,
      nextForX: 8357339,
    },
    {
      id: 8357337,
      reserveX: '0',
      reserveY: '2080338',
      priceQ128x128: '9074079694741859543261646',
      nextForY: 8357336,
      nextForX: 8357338,
    },
    {
      id: 8357336,
      reserveX: '0',
      reserveY: '2078474',
      priceQ128x128: '9065014680061797745516130',
      nextForY: 8357335,
      nextForX: 8357337,
    },
    {
      id: 8357335,
      reserveX: '0',
      reserveY: '2076611',
      priceQ128x128: '9055958721340457288227902',
      nextForY: 8357334,
      nextForX: 8357336,
    },
    {
      id: 8357334,
      reserveX: '0',
      reserveY: '2074751',
      priceQ128x128: '9046911809530926361866036',
      nextForY: 8357333,
      nextForX: 8357335,
    },
    {
      id: 8357333,
      reserveX: '0',
      reserveY: '2072892',
      priceQ128x128: '9037873935595331030835200',
      nextForY: 8357332,
      nextForX: 8357334,
    },
    {
      id: 8357332,
      reserveX: '0',
      reserveY: '2071035',
      priceQ128x128: '9028845090504826204630570',
      nextForY: 8357331,
      nextForX: 8357333,
    },
    {
      id: 8357331,
      reserveX: '0',
      reserveY: '2069179',
      priceQ128x128: '9019825265239586618012557',
      nextForY: 8357330,
      nextForX: 8357332,
    },
    {
      id: 8357330,
      reserveX: '0',
      reserveY: '2067326',
      priceQ128x128: '9010814450788797820192365',
      nextForY: 8357329,
      nextForX: 8357331,
    },
    {
      id: 8357329,
      reserveX: '0',
      reserveY: '2065475',
      priceQ128x128: '9001812638150647173019346',
      nextForY: 8357328,
      nextForX: 8357330,
    },
    {
      id: 8357328,
      reserveX: '0',
      reserveY: '2063625',
      priceQ128x128: '8992819818332314858161184',
      nextForY: 8357327,
      nextForX: 8357329,
    },
    {
      id: 8357327,
      reserveX: '0',
      reserveY: '2061777',
      priceQ128x128: '8983835982349964893267916',
      nextForY: 8357326,
      nextForX: 8357328,
    },
    {
      id: 8357326,
      reserveX: '0',
      reserveY: '2059931',
      priceQ128x128: '8974861121228736157110806',
      nextForY: 8357325,
      nextForX: 8357327,
    },
    {
      id: 8357325,
      reserveX: '0',
      reserveY: '2058087',
      priceQ128x128: '8965895226002733423687119',
      nextForY: 8357324,
      nextForX: 8357326,
    },
    {
      id: 8357324,
      reserveX: '0',
      reserveY: '2056245',
      priceQ128x128: '8956938287715018405281837',
      nextForY: 8357323,
      nextForX: 8357325,
    },
    {
      id: 8357323,
      reserveX: '0',
      reserveY: '2054404',
      priceQ128x128: '8947990297417600804477359',
      nextForY: 8357322,
      nextForX: 8357324,
    },
    {
      id: 8357322,
      reserveX: '0',
      reserveY: '2052566',
      priceQ128x128: '8939051246171429375102257',
      nextForY: 8357321,
      nextForX: 8357323,
    },
    {
      id: 8357321,
      reserveX: '0',
      reserveY: '2086987',
      priceQ128x128: '8930121125046382992110147',
      nextForY: 8357320,
      nextForX: 8357322,
    },
    {
      id: 8357320,
      reserveX: '0',
      reserveY: '2086914',
      priceQ128x128: '8921199925121261730379767',
      nextForY: 8357319,
      nextForX: 8357321,
    },
    {
      id: 8357319,
      reserveX: '0',
      reserveY: '2086829',
      priceQ128x128: '8912287637483777952427340',
      nextForY: 8357318,
      nextForX: 8357320,
    },
    {
      id: 8357318,
      reserveX: '0',
      reserveY: '2086743',
      priceQ128x128: '8903384253230547405022318',
      nextForY: 8357317,
      nextForX: 8357319,
    },
    {
      id: 8357317,
      reserveX: '0',
      reserveY: '2086658',
      priceQ128x128: '8894489763467080324697620',
      nextForY: 8357316,
      nextForX: 8357318,
    },
    {
      id: 8357316,
      reserveX: '0',
      reserveY: '2086573',
      priceQ128x128: '8885604159307772552145474',
      nextForY: 8357315,
      nextForX: 8357317,
    },
    {
      id: 8357315,
      reserveX: '0',
      reserveY: '2086487',
      priceQ128x128: '8876727431875896655489984',
      nextForY: 8357314,
      nextForX: 8357316,
    },
    {
      id: 8357314,
      reserveX: '0',
      reserveY: '2086402',
      priceQ128x128: '8867859572303593062427557',
      nextForY: 8357313,
      nextForX: 8357315,
    },
    {
      id: 8357313,
      reserveX: '0',
      reserveY: '2086317',
      priceQ128x128: '8859000571731861201226331',
      nextForY: 8357312,
      nextForX: 8357314,
    },
    {
      id: 8357312,
      reserveX: '0',
      reserveY: '2086232',
      priceQ128x128: '8850150421310550650575755',
      nextForY: 8357311,
      nextForX: 8357313,
    },
    {
      id: 8357311,
      reserveX: '0',
      reserveY: '2086148',
      priceQ128x128: '8841309112198352298277477',
      nextForY: 8357310,
      nextForX: 8357312,
    },
    {
      id: 8357310,
      reserveX: '0',
      reserveY: '2086063',
      priceQ128x128: '8832476635562789508768709',
      nextForY: 8357309,
      nextForX: 8357311,
    },
    {
      id: 8357309,
      reserveX: '0',
      reserveY: '2085978',
      priceQ128x128: '8823652982580209299469239',
      nextForY: 8357308,
      nextForX: 8357310,
    },
    {
      id: 8357308,
      reserveX: '0',
      reserveY: '2085894',
      priceQ128x128: '8814838144435773525943296',
      nextForY: 8357307,
      nextForX: 8357309,
    },
    {
      id: 8357307,
      reserveX: '0',
      reserveY: '2085809',
      priceQ128x128: '8806032112323450075867429',
      nextForY: 8357306,
      nextForX: 8357308,
    },
    {
      id: 8357306,
      reserveX: '0',
      reserveY: '2085725',
      priceQ128x128: '8797234877446004071795633',
      nextForY: 8357305,
      nextForX: 8357307,
    },
    {
      id: 8357305,
      reserveX: '0',
      reserveY: '2085640',
      priceQ128x128: '8788446431014989082712920',
      nextForY: 8357304,
      nextForX: 8357306,
    },
    {
      id: 8357304,
      reserveX: '0',
      reserveY: '2085556',
      priceQ128x128: '8779666764250738344368552',
      nextForY: 8357303,
      nextForX: 8357305,
    },
    {
      id: 8357303,
      reserveX: '0',
      reserveY: '2085472',
      priceQ128x128: '8770895868382355988380171',
      nextForY: 8357302,
      nextForX: 8357304,
    },
    {
      id: 8357302,
      reserveX: '0',
      reserveY: '2085388',
      priceQ128x128: '8762133734647708280100071',
      nextForY: 8357301,
      nextForX: 8357303,
    },
    {
      id: 8357301,
      reserveX: '0',
      reserveY: '2085304',
      priceQ128x128: '8753380354293414865234836',
      nextForY: 8357300,
      nextForX: 8357302,
    },
    {
      id: 8357300,
      reserveX: '0',
      reserveY: '2085220',
      priceQ128x128: '8744635718574840025209627',
      nextForY: 8357299,
      nextForX: 8357301,
    },
    {
      id: 8357299,
      reserveX: '0',
      reserveY: '2085136',
      priceQ128x128: '8735899818756083941268358',
      nextForY: 8357298,
      nextForX: 8357300,
    },
    {
      id: 8357298,
      reserveX: '0',
      reserveY: '2085052',
      priceQ128x128: '8727172646109973967301057',
      nextForY: 8357297,
      nextForX: 8357299,
    },
    {
      id: 8357297,
      reserveX: '0',
      reserveY: '2189533',
      priceQ128x128: '8718454191918055911389668',
      nextForY: 8357296,
      nextForX: 8357298,
    },
    {
      id: 8357296,
      reserveX: '0',
      reserveY: '352706',
      priceQ128x128: '8709744447470585326063604',
      nextForY: 8357295,
      nextForX: 8357297,
    },
    {
      id: 8357295,
      reserveX: '0',
      reserveY: '352602',
      priceQ128x128: '8701043404066518807256348',
      nextForY: 8357294,
      nextForX: 8357296,
    },
    {
      id: 8357294,
      reserveX: '0',
      reserveY: '352498',
      priceQ128x128: '8692351053013505301954393',
      nextForY: 8357293,
      nextForX: 8357295,
    },
    {
      id: 8357293,
      reserveX: '0',
      reserveY: '352394',
      priceQ128x128: '8683667385627877424529864',
      nextForY: 8357292,
      nextForX: 8357294,
    },
    {
      id: 8357292,
      reserveX: '0',
      reserveY: '352290',
      priceQ128x128: '8674992393234642781748115',
      nextForY: 8357291,
      nextForX: 8357293,
    },
    {
      id: 8357291,
      reserveX: '0',
      reserveY: '352186',
      priceQ128x128: '8666326067167475306441674',
      nextForY: 8357290,
      nextForX: 8357292,
    },
    {
      id: 8357290,
      reserveX: '0',
      reserveY: '352082',
      priceQ128x128: '8657668398768706599841832',
      nextForY: 8357289,
      nextForX: 8357291,
    },
    {
      id: 8357289,
      reserveX: '0',
      reserveY: '351978',
      priceQ128x128: '8649019379389317282559273',
      nextForY: 8357288,
      nextForX: 8357290,
    },
    {
      id: 8357288,
      reserveX: '0',
      reserveY: '351874',
      priceQ128x128: '8640379000388928354205068',
      nextForY: 8357287,
      nextForX: 8357289,
    },
    {
      id: 8357287,
      reserveX: '0',
      reserveY: '351771',
      priceQ128x128: '8631747253135792561643424',
      nextForY: 8357286,
      nextForX: 8357288,
    },
    {
      id: 8357286,
      reserveX: '0',
      reserveY: '351667',
      priceQ128x128: '8623124129006785775867557',
      nextForY: 8357285,
      nextForX: 8357287,
    },
    {
      id: 8357285,
      reserveX: '0',
      reserveY: '351564',
      priceQ128x128: '8614509619387398377490067',
      nextForY: 8357284,
      nextForX: 8357286,
    },
    {
      id: 8357284,
      reserveX: '0',
      reserveY: '351461',
      priceQ128x128: '8605903715671726650839227',
      nextForY: 8357283,
      nextForX: 8357285,
    },
    {
      id: 8357283,
      reserveX: '0',
      reserveY: '351358',
      priceQ128x128: '8597306409262464186652575',
      nextForY: 8357282,
      nextForX: 8357284,
    },
    {
      id: 8357282,
      reserveX: '0',
      reserveY: '351255',
      priceQ128x128: '8588717691570893293359216',
      nextForY: 8357281,
      nextForX: 8357283,
    },
    {
      id: 8357281,
      reserveX: '0',
      reserveY: '351152',
      priceQ128x128: '8580137554016876416942273',
      nextForY: 8357280,
      nextForX: 8357282,
    },
    {
      id: 8357280,
      reserveX: '0',
      reserveY: '351049',
      priceQ128x128: '8571565988028847569372900',
      nextForY: 8357279,
      nextForX: 8357281,
    },
    {
      id: 8357279,
      reserveX: '0',
      reserveY: '350946',
      priceQ128x128: '8563002985043803765607293',
      nextForY: 8357278,
      nextForX: 8357280,
    },
    {
      id: 8357278,
      reserveX: '0',
      reserveY: '350844',
      priceQ128x128: '8554448536507296469138155',
      nextForY: 8357277,
      nextForX: 8357279,
    },
    {
      id: 8357277,
      reserveX: '0',
      reserveY: '350741',
      priceQ128x128: '8545902633873423046092063',
      nextForY: 8357276,
      nextForX: 8357278,
    },
    {
      id: 8357276,
      reserveX: '0',
      reserveY: '350639',
      priceQ128x128: '8537365268604818227864199',
      nextForY: 8357275,
      nextForX: 8357277,
    },
    {
      id: 8357275,
      reserveX: '0',
      reserveY: '350537',
      priceQ128x128: '8528836432172645582281917',
      nextForY: 8357274,
      nextForX: 8357276,
    },
    {
      id: 8357274,
      reserveX: '0',
      reserveY: '350434',
      priceQ128x128: '8520316116056588993288628',
      nextForY: 8357273,
      nextForX: 8357275,
    },
    {
      id: 8357273,
      reserveX: '0',
      reserveY: '360331',
      priceQ128x128: '8511804311744844149139489',
      nextForY: 8357272,
      nextForX: 8357274,
    },
    {
      id: 8357272,
      reserveX: '0',
      reserveY: '266670',
      priceQ128x128: '8503301010734110039100388',
      nextForY: 8357271,
      nextForX: 8357273,
    },
    {
      id: 8357271,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8494806204529580458641746',
      nextForY: 8357270,
      nextForX: 8357272,
    },
    {
      id: 8357270,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8486319884644935523118628',
      nextForY: 8357269,
      nextForX: 8357271,
    },
    {
      id: 8357269,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8477842042602333189928699',
      nextForY: 8357268,
      nextForX: 8357270,
    },
    {
      id: 8357268,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8469372669932400789139560',
      nextForY: 8357267,
      nextForX: 8357269,
    },
    {
      id: 8357267,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8460911758174226562576983',
      nextForY: 8357266,
      nextForX: 8357268,
    },
    {
      id: 8357266,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8452459298875351211365617',
      nextForY: 8357265,
      nextForX: 8357267,
    },
    {
      id: 8357265,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8444015283591759451913703',
      nextForY: 8357264,
      nextForX: 8357266,
    },
    {
      id: 8357264,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8435579703887871580333370',
      nextForY: 8357263,
      nextForX: 8357265,
    },
    {
      id: 8357263,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8427152551336535045288082',
      nextForY: 8357262,
      nextForX: 8357264,
    },
    {
      id: 8357262,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8418733817519016029258823',
      nextForY: 8357261,
      nextForX: 8357263,
    },
    {
      id: 8357261,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8410323494024991038220602',
      nextForY: 8357260,
      nextForX: 8357262,
    },
    {
      id: 8357260,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8401921572452538499720881',
      nextForY: 8357259,
      nextForX: 8357261,
    },
    {
      id: 8357259,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8393528044408130369351530',
      nextForY: 8357258,
      nextForX: 8357260,
    },
    {
      id: 8357258,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8385142901506623745605924',
      nextForY: 8357257,
      nextForX: 8357259,
    },
    {
      id: 8357257,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8376766135371252493112811',
      nextForY: 8357256,
      nextForX: 8357258,
    },
    {
      id: 8357256,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8368397737633618874238573',
      nextForY: 8357255,
      nextForX: 8357257,
    },
    {
      id: 8357255,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8360037699933685189049523',
      nextForY: 8357254,
      nextForX: 8357256,
    },
    {
      id: 8357254,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8351686013919765423625897',
      nextForY: 8357253,
      nextForX: 8357255,
    },
    {
      id: 8357253,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8343342671248516906719178',
      nextForY: 8357252,
      nextForX: 8357254,
    },
    {
      id: 8357252,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8335007663584931974744434',
      nextForY: 8357251,
      nextForX: 8357253,
    },
    {
      id: 8357251,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8326680982602329645099334',
      nextForY: 8357250,
      nextForX: 8357252,
    },
    {
      id: 8357250,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8318362619982347297801533',
      nextForY: 8357249,
      nextForX: 8357251,
    },
    {
      id: 8357249,
      reserveX: '0',
      reserveY: '102097',
      priceQ128x128: '8310052567414932365436097',
      nextForY: 16777215,
      nextForX: 8357250,
    },
  ],
  binsB: [
    {
      id: 8357370,
      reserveX: '123273832383205',
      reserveY: '50618',
      priceQ128x128: '9378365320401015060422035',
      nextForY: 8357369,
      nextForX: 0,
    },
  ],
  reserve0: '123273832383205',
  reserve1: '126359897',
  blockNumber: '37909484',
}

const binsBackwards = [
  {
    id: 8386219,
    reserveX: 273216450261539n,
    reserveY: 21221266n,
    priceQ128x128: 16146465845338237803995448140n,
    nextForY: 8386218,
    nextForX: 8386220,
  },
  {
    id: 8386220,
    reserveX: 498814376093722125n,
    reserveY: 0n,
    priceQ128x128: 16307930503791620182035402622n,
    nextForY: 8386219,
    nextForX: 8386221,
  },
  {
    id: 8386221,
    reserveX: 545647727319931184n,
    reserveY: 0n,
    priceQ128x128: 16471009808829536383855756648n,
    nextForY: 8386220,
    nextForX: 8386222,
  },
  {
    id: 8386222,
    reserveX: 554198473282442745n,
    reserveY: 0n,
    priceQ128x128: 16635719906917831747694314214n,
    nextForY: 8386221,
    nextForX: 0,
  },
]

const binsForwards = [
  {
    id: 8386219,
    reserveX: 273216450261539n,
    reserveY: 21221266n,
    priceQ128x128: 16146465845338237803995448140n,
    nextForY: 8386218,
    nextForX: 8386220,
  },
  {
    id: 8386218,
    reserveX: 0n,
    reserveY: 18677654n,
    priceQ128x128: 15986599846869542380193513010n,
    nextForY: 8386217,
    nextForX: 8386219,
  },
  {
    id: 8386217,
    reserveX: 0n,
    reserveY: 15796422n,
    priceQ128x128: 15828316680068853841775755455n,
    nextForY: 8386216,
    nextForX: 8386218,
  },
  {
    id: 8386216,
    reserveX: 0n,
    reserveY: 13122363n,
    priceQ128x128: 15671600673335498853243322233n,
    nextForY: 8386215,
    nextForX: 8386217,
  },
  {
    id: 8386215,
    reserveX: 0n,
    reserveY: 10680120n,
    priceQ128x128: 15516436310233167181429031914n,
    nextForY: 8386214,
    nextForX: 8386216,
  },
  {
    id: 8386214,
    reserveX: 0n,
    reserveY: 7973504n,
    priceQ128x128: 15362808227953630872702011796n,
    nextForY: 8386213,
    nextForX: 8386215,
  },
  {
    id: 8386213,
    reserveX: 0n,
    reserveY: 5223409n,
    priceQ128x128: 15210701215795674131388130491n,
    nextForY: 8386212,
    nextForX: 8386214,
  },
  {
    id: 8386212,
    reserveX: 0n,
    reserveY: 10592697n,
    priceQ128x128: 15060100213659083298404089595n,
    nextForY: 8386211,
    nextForX: 8386213,
  },
  {
    id: 8386211,
    reserveX: 0n,
    reserveY: 14745432n,
    priceQ128x128: 14910990310553547820202068906n,
    nextForY: 8386210,
    nextForX: 8386212,
  },
  {
    id: 8386210,
    reserveX: 0n,
    reserveY: 25353398n,
    priceQ128x128: 14763356743122324574457493966n,
    nextForY: 8386209,
    nextForX: 8386211,
  },
  {
    id: 8386209,
    reserveX: 0n,
    reserveY: 29306614n,
    priceQ128x128: 14617184894180519380650984125n,
    nextForY: 8386208,
    nextForX: 8386210,
  },
  {
    id: 8386208,
    reserveX: 0n,
    reserveY: 33473280n,
    priceQ128x128: 14472460291267840970941568441n,
    nextForY: 8386207,
    nextForX: 8386209,
  },
  {
    id: 8386207,
    reserveX: 0n,
    reserveY: 38083400n,
    priceQ128x128: 14329168605215684129645117268n,
    nextForY: 8386206,
    nextForX: 8386208,
  },
  {
    id: 8386206,
    reserveX: 0n,
    reserveY: 42694575n,
    priceQ128x128: 14187295648728400128361502246n,
    nextForY: 8386205,
    nextForX: 8386207,
  },
  {
    id: 8386205,
    reserveX: 0n,
    reserveY: 47307734n,
    priceQ128x128: 14046827374978613988476734897n,
    nextForY: 8386204,
    nextForX: 8386206,
  },
  {
    id: 8386204,
    reserveX: 0n,
    reserveY: 52231069n,
    priceQ128x128: 13907749876216449493541321680n,
    nextForY: 8386203,
    nextForX: 8386205,
  },
  {
    id: 8386203,
    reserveX: 0n,
    reserveY: 56603462n,
    priceQ128x128: 13770049382392524251031011564n,
    nextForY: 8386202,
    nextForX: 8386204,
  },
  {
    id: 8386202,
    reserveX: 0n,
    reserveY: 56621812n,
    priceQ128x128: 13633712259794578466367338182n,
    nextForY: 8386201,
    nextForX: 8386203,
  },
  {
    id: 8386201,
    reserveX: 0n,
    reserveY: 27317897n,
    priceQ128x128: 13498725009697602441947859586n,
    nextForY: 8386200,
    nextForX: 8386202,
  },
  {
    id: 8386200,
    reserveX: 0n,
    reserveY: 8780056n,
    priceQ128x128: 13365074267027329150443425333n,
    nextForY: 8386199,
    nextForX: 8386201,
  },
  {
    id: 8386199,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 13232746799036959554894480528n,
    nextForY: 8386198,
    nextForX: 8386200,
  },
  {
    id: 8386198,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 13101729503996989658311366859n,
    nextForY: 8386197,
    nextForX: 8386199,
  },
  {
    id: 8386197,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12972009409898009562684521643n,
    nextForY: 8386196,
    nextForX: 8386198,
  },
  {
    id: 8386196,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12843573673166346101667843211n,
    nextForY: 8386195,
    nextForX: 8386197,
  },
  {
    id: 8386195,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12716409577392421882839448723n,
    nextForY: 8386194,
    nextForX: 8386196,
  },
  {
    id: 8386194,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12590504532071704834494503687n,
    nextForY: 8386193,
    nextForX: 8386195,
  },
  {
    id: 8386193,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12465846071358123598509409591n,
    nextForY: 8386192,
    nextForX: 8386194,
  },
  {
    id: 8386192,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12342421852829825345058821377n,
    nextForY: 8386191,
    nextForX: 8386193,
  },
  {
    id: 8386191,
    reserveX: 0n,
    reserveY: 1128220n,
    priceQ128x128: 12220219656267153806988932056n,
    nextForY: 8386190,
    nextForX: 8386192,
  },
  {
    id: 8386190,
    reserveX: 0n,
    reserveY: 1128221n,
    priceQ128x128: 12099227382442726541573200056n,
    nextForY: 16777215,
    nextForX: 8386191,
  },
]

describe('HyperBrick', () => {
  let pool: HyperBrickRPool

  beforeAll(async () => {
    const activeId = 8386219
    const binStep = 100
    const baseFactorBps = 10000n

    const binsFMap = binsForwards.reduce((acc: BinMap, b) => {
      const newBin = {} as {
        id: number
        reserveX: bigint
        reserveY: bigint
        priceQ128x128: bigint
        nextForY: number
        nextForX: number
      }

      newBin.id = b.id
      newBin.reserveX = BigInt(b.reserveX)
      newBin.reserveY = BigInt(b.reserveY)
      newBin.priceQ128x128 = BigInt(b.priceQ128x128)
      newBin.nextForX = b.nextForX
      newBin.nextForY = b.nextForY

      acc[newBin.id] = newBin
      return acc
    }, {})

    const binsBMap = binsBackwards.reduce((acc: BinMap, b) => {
      const newBin = {} as {
        id: number
        reserveX: bigint
        reserveY: bigint
        priceQ128x128: bigint
        nextForY: number
        nextForX: number
      }

      newBin.id = b.id
      newBin.reserveX = BigInt(b.reserveX)
      newBin.reserveY = BigInt(b.reserveY)
      newBin.priceQ128x128 = BigInt(b.priceQ128x128)
      newBin.nextForX = b.nextForX
      newBin.nextForY = b.nextForY

      acc[newBin.id] = newBin
      return acc
    }, {})

    pool = new HyperBrickRPool(
      '0x3e909C28046457997E72A810f8cDAFf28BD2275d',
      zeroAddress,
      tokenBase('WHYPE', zeroAddress, 18),
      tokenBase('USDT0', zeroAddress, 6),
      2526799211607000144n,
      550485393n,
      activeId,
      binStep,
      BigInt(baseFactorBps),
      true,
      true,
      binsFMap,
      binsBMap,
      routeGasEstimates.HYPERBRICK_BUY,
      routeGasEstimates.HYPERBRICK_SELL,
    )
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(Number(parseUnits('1', 18)), true)
    expect(value.out).toBe(46652692)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(Number(parseUnits('1', 6)), false)
    expect(value.out).toBe(20659866731261436)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(Number(parseUnits('1', 6)), true)
    expect(value.inp).toBe(21287603691369424)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(Number(parseUnits('1', 18)), false)
    expect(value.inp).toBe(48651145)
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(4.745019846734928e-11)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(21074727446.88529)
  })
})

describe('HyperBrickMonad', () => {
  let pool: HyperBrickRPool

  beforeAll(async () => {
    const activeId = monadBinInfo.activeId
    const binStep = monadBinInfo.binStep
    const baseFactorBps = monadBinInfo.baseFactorBps

    const binsFMap = monadBinInfo.binsF.reduce((acc: BinMap, b) => {
      const newBin = {} as {
        id: number
        reserveX: bigint
        reserveY: bigint
        priceQ128x128: bigint
        nextForY: number
        nextForX: number
      }

      newBin.id = b.id
      newBin.reserveX = BigInt(b.reserveX)
      newBin.reserveY = BigInt(b.reserveY)
      newBin.priceQ128x128 = BigInt(b.priceQ128x128)
      newBin.nextForX = b.nextForX
      newBin.nextForY = b.nextForY

      acc[newBin.id] = newBin
      return acc
    }, {})

    const binsBMap = monadBinInfo.binsB.reduce((acc: BinMap, b) => {
      const newBin = {} as {
        id: number
        reserveX: bigint
        reserveY: bigint
        priceQ128x128: bigint
        nextForY: number
        nextForX: number
      }

      newBin.id = b.id
      newBin.reserveX = BigInt(b.reserveX)
      newBin.reserveY = BigInt(b.reserveY)
      newBin.priceQ128x128 = BigInt(b.priceQ128x128)
      newBin.nextForX = b.nextForX
      newBin.nextForY = b.nextForY

      acc[newBin.id] = newBin
      return acc
    }, {})

    pool = new HyperBrickRPool(
      monadBinInfo.pair as Address,
      zeroAddress,
      tokenBase('MON', zeroAddress, 18),
      tokenBase('USDC', zeroAddress, 6),
      BigInt(monadBinInfo.reserve0),
      BigInt(monadBinInfo.reserve1),
      activeId,
      binStep,
      BigInt(baseFactorBps),
      true,
      true,
      binsFMap,
      binsBMap,
      routeGasEstimates.HYPERBRICK_BUY,
      routeGasEstimates.HYPERBRICK_SELL,
    )
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(Number(parseUnits('1', 18)), true)
    expect(value.out).toBe(27503)
  })

  it('should calcOutByIn token1->token0', () => {
    expect(() => pool.calcOutByIn(Number(parseUnits('1', 6)), false)).toThrow(
      '[0xf6BB23AEFE00fdF1a6f5178a0994d0d1582cDBF7] Insufficient liquidity in pool reserves: 123273832383205, 126359897, amount 1000000',
    )
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(Number(parseUnits('1', 6)), true)
    expect(value.inp).toBe(36702233350233686000)
  })

  it('should calcInByOut token1->token0', () => {
    expect(() => pool.calcInByOut(Number(parseUnits('1', 18)), false)).toThrow(
      '[0xf6BB23AEFE00fdF1a6f5178a0994d0d1582cDBF7] Insufficient liquidity in pool reserves: 123273832383205, 126359897, amount 1000000000000000000',
    )
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(2.756053863529234e-14)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(36283761113415.3)
  })
})
