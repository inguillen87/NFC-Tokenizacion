import {PrizeRedeemDesk} from "../../../../components/prize-redeem-desk";
import {requireDashboardSession} from "../../../../lib/session";

// Mostrador de canje de cupones de premio (QR o código).
export default async function PrizeRedeemPage(){
  await requireDashboardSession("rewards:validate");
  return <PrizeRedeemDesk/>;
}
