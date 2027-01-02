import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faAppleWhole, faArrowRightArrowLeft, faArrowTrendUp, faArrowUpFromBracket, faAward, faBaby, faBagShopping, faBasketShopping, faBed,
  faBicycle, faBolt, faBookOpen, faBoxOpen, faBriefcase, faBroom, faBuilding, faBuildingColumns, faBullhorn, faBus, faCakeCandles,
  faCalculator, faCalendar, faCalendarDay, faCalendarDays, faCalendarWeek, faCamera, faCameraRetro, faCampground, faCar, faCashRegister,
  faCat, faChalkboardUser, faChampagneGlasses, faChartColumn, faChartLine, faChartPie, faCheck, faChildren, faCloud, faClover, faCoins,
  faCommentsDollar, faCouch, faCrown, faDice, faDog, faDroplet, faDumbbell, faEllipsis, faEnvelope, faEnvelopeOpenText, faEuroSign,
  faExclamation, faEye, faFaceSmile, faFileInvoiceDollar, faFileSignature, faFilm, faFire, faForward, faFutbol, faGamepad, faGasPump,
  faGear, faGem, faGift, faGifts, faGlasses, faGraduationCap, faGuitar, faHammer, faHandHoldingDollar, faHandHoldingHeart, faHandshake,
  faHeadphones, faHeartPulse, faHospital, faHouse, faHouseChimneyUser, faIceCream, faIdCard, faIndustry, faKey, faLandmark, faLaptop,
  faLaptopCode, faLayerGroup, faLeaf, faLifeRing, faLightbulb, faListUl, faLock, faMedal, faMicrophone, faMinus, faMobileScreenButton,
  faMoneyBillWave, faMoneyBills, faMoneyCheckDollar, faMotorcycle, faMugHot, faMusic, faNewspaper, faPaintRoller, faPalette, faPaw, faPen,
  faPeopleRoof, faPercent, faPersonSwimming, faPiggyBank, faPills, faPizzaSlice, faPlane, faPlug, faPlus, faRankingStar, faReceipt,
  faRecycle, faRepeat, faRightFromBracket, faRing, faRotate, faRotateLeft, faSackDollar, faScaleBalanced, faScissors, faSeedling, faShieldHalved, faShirt,
  faShop, faSoap, faSocks, faSprayCanSparkles, faSquareParking, faStar, faStethoscope, faStore, faSuitcaseRolling, faSyringe, faTag,
  faTags, faTaxi, faTicket, faTooth, faTrain, faTrashCan, faTrophy, faTruck, faTv, faUmbrellaBeach, faUser, faUserNurse, faUserPlus,
  faUserShield, faUserTie, faUsers, faUtensils, faVault, faWallet, faWarehouse, faWifi, faWineGlass, faWrench
} from '@fortawesome/free-solid-svg-icons';
import { TypeCode } from '../models/category';

// Alle iconen die de app bij hun naam opzoekt: die van de categorieen staan met hun naam in de database
const ALL: IconDefinition[] = [
  faAppleWhole, faArrowRightArrowLeft, faArrowTrendUp, faArrowUpFromBracket, faAward, faBaby, faBagShopping, faBasketShopping, faBed,
  faBicycle, faBolt, faBookOpen, faBoxOpen, faBriefcase, faBroom, faBuilding, faBuildingColumns, faBullhorn, faBus, faCakeCandles,
  faCalculator, faCalendar, faCalendarDay, faCalendarDays, faCalendarWeek, faCamera, faCameraRetro, faCampground, faCar, faCashRegister,
  faCat, faChalkboardUser, faChampagneGlasses, faChartColumn, faChartLine, faChartPie, faCheck, faChildren, faCloud, faClover, faCoins,
  faCommentsDollar, faCouch, faCrown, faDice, faDog, faDroplet, faDumbbell, faEllipsis, faEnvelope, faEnvelopeOpenText, faEuroSign,
  faExclamation, faEye, faFaceSmile, faFileInvoiceDollar, faFileSignature, faFilm, faFire, faForward, faFutbol, faGamepad, faGasPump,
  faGear, faGem, faGift, faGifts, faGlasses, faGraduationCap, faGuitar, faHammer, faHandHoldingDollar, faHandHoldingHeart, faHandshake,
  faHeadphones, faHeartPulse, faHospital, faHouse, faHouseChimneyUser, faIceCream, faIdCard, faIndustry, faKey, faLandmark, faLaptop,
  faLaptopCode, faLayerGroup, faLeaf, faLifeRing, faLightbulb, faListUl, faLock, faMedal, faMicrophone, faMinus, faMobileScreenButton,
  faMoneyBillWave, faMoneyBills, faMoneyCheckDollar, faMotorcycle, faMugHot, faMusic, faNewspaper, faPaintRoller, faPalette, faPaw, faPen,
  faPeopleRoof, faPercent, faPersonSwimming, faPiggyBank, faPills, faPizzaSlice, faPlane, faPlug, faPlus, faRankingStar, faReceipt,
  faRecycle, faRepeat, faRightFromBracket, faRing, faRotate, faRotateLeft, faSackDollar, faScaleBalanced, faScissors, faSeedling, faShieldHalved, faShirt,
  faShop, faSoap, faSocks, faSprayCanSparkles, faSquareParking, faStar, faStethoscope, faStore, faSuitcaseRolling, faSyringe, faTag,
  faTags, faTaxi, faTicket, faTooth, faTrain, faTrashCan, faTrophy, faTruck, faTv, faUmbrellaBeach, faUser, faUserNurse, faUserPlus,
  faUserShield, faUserTie, faUsers, faUtensils, faVault, faWallet, faWarehouse, faWifi, faWineGlass, faWrench
];
const BY_NAME = new Map(ALL.map((icon) => [icon.iconName as string, icon]));

// Het icoon bij een naam, bv. 'piggy-bank'
export function iconOf(name: string): IconDefinition {
  return BY_NAME.get(name) ?? faTag;
}

// De iconen waaruit je kan kiezen voor een eigen categorie
export const ICONS: Record<TypeCode, string[]> = {
  income: ['briefcase', 'laptop-code', 'hand-holding-dollar', 'money-bill-wave', 'coins', 'sack-dollar', 'wallet', 'vault', 'chart-line', 'percent', 'money-check-dollar', 'receipt',
    'store', 'tags', 'handshake', 'key', 'children', 'graduation-cap', 'trophy', 'ticket', 'cake-candles', 'envelope-open-text', 'hand-holding-heart', 'landmark',
    'money-bills', 'file-invoice-dollar', 'calculator', 'cash-register', 'box-open', 'user-tie', 'users', 'building', 'medal', 'clover', 'dice', 'comments-dollar',
    'gifts', 'award', 'star', 'crown', 'ranking-star', 'arrow-trend-up', 'chart-pie', 'scale-balanced', 'file-signature', 'id-card', 'chalkboard-user', 'user-nurse',
    'warehouse', 'shop', 'recycle', 'camera-retro', 'microphone', 'guitar', 'paint-roller', 'industry', 'euro-sign', 'people-roof', 'bullhorn', 'truck'],
  expense: ['house', 'bolt', 'wifi', 'mobile-screen-button', 'tv', 'shield-halved', 'gas-pump', 'bicycle', 'wrench', 'couch', 'paw', 'baby',
    'shirt', 'gem', 'scissors', 'tooth', 'pills', 'dumbbell', 'book-open', 'music', 'gamepad', 'plane', 'mug-hot', 'seedling',
    'droplet', 'fire', 'plug', 'broom', 'hammer', 'bed', 'glasses', 'stethoscope', 'train', 'umbrella-beach', 'film', 'palette',
    'lightbulb', 'soap', 'socks', 'ring', 'wine-glass', 'pizza-slice', 'ice-cream', 'apple-whole', 'bus', 'taxi', 'motorcycle', 'square-parking',
    'campground', 'person-swimming', 'futbol', 'headphones', 'dog', 'cat', 'syringe', 'leaf', 'hospital', 'newspaper', 'laptop', 'suitcase-rolling'],
};
