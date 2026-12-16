import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// Incremento del piloto Balmec aprobado por el dueño del repositorio (no es una revisión independiente).
// Cada archivo queda fijado a bytes exactos: cualquier cambio posterior vuelve a requerir registro explícito.
export const OWNER_PILOT_CHANGED=Object.freeze({
 "apps/dashboard/src/app/(app)/analytics/map/page.tsx":Object.freeze({before:'0113a4314a84a1fba2e1266dc1680a7bce16ff8f51fbe7c6be8103d7aaff236e',after:'4becbb1cb7f57ec84aaa42b52bf0f0846a016552567e35622b9cdbe94b626b88'}),
 "apps/dashboard/src/app/(app)/analytics/page.tsx":Object.freeze({before:'fc408ded1bb0585339d4136aa1e9fe64a7a14f24e9935315d760a126dab7a219',after:'441ab65dfcfb92a982d0f5578029445dcbf6ccfcbfebf1d1bbd020219189bccb'}),
 "apps/dashboard/src/app/(app)/api-keys/page.tsx":Object.freeze({before:'974ffa105a3b81a386c5430721af7180abc0778f2781855efac45807a1cd8657',after:'e20af941c55a9dccc9deee35c6a54f32d8b25cf82ae88ad6acecce25fcac6fa2'}),
 "apps/dashboard/src/app/(app)/batches/page.tsx":Object.freeze({before:'fd3751777ab87c853076ef90be0e8b8a5e43f14f693a8a76a7a624c99beb5c45',after:'a3ad5e59c6d6d075bf68d35aa13108e9b8b3b0dd3c730acbd7262273bf22153a'}),
 "apps/dashboard/src/app/(app)/billing/page.tsx":Object.freeze({before:'fa381d6ae63ca4c2ee9ff97e415bc3ff2d5390c98d02f7bcdfb53256740d3ebb',after:'2438c3b4a5ed4a3ecc10392a42d841af302f4cf592de621cd69052e935a349c7'}),
 "apps/dashboard/src/app/(app)/consumer-network/order-requests/page.tsx":Object.freeze({before:'69a3ae2743a9c7312783c36d1d580c6e7fdeebe4aee7805294777df823e3e2b6',after:'c02bc9dd2d1154ee9d7ca2da878d5697e3277ee77a5f43d60aba603f9c0f95b2'}),
 "apps/dashboard/src/app/(app)/consumer-network/overview/loading.tsx":Object.freeze({before:'74d271b92d1da5436856a09b052a12720b9d8584d4ba40bdbbed17ad9552dee7',after:'f258fdd9d6cfb248850e95c273359652bd11f2f1435d973404b43ab0ae8d4732'}),
 "apps/dashboard/src/app/(app)/consumer-network/overview/page.tsx":Object.freeze({before:'da8e98d784164ddc1971009d1deba5301068b7c4aa22be0e21aaeb5e8a19a194',after:'5a2402b459cd5c8d34d4a1313e26db089b853b0aba11972c6b81b7f7217286a5'}),
 "apps/dashboard/src/app/(app)/demo-globe/page.tsx":Object.freeze({before:'b75f1ad3a8df4379a1dd3bbb597bbd71433c7716a2b2b680744b3cdcc5f0f601',after:'f69ffd74b1bca4599193d1f68c5f5e6ec2cf5b2b6eb7253bf0b4583567dade1d'}),
 "apps/dashboard/src/app/(app)/demo-lab/mobile/[tenant]/[itemId]/page.tsx":Object.freeze({before:'60dab0623cfff6608ea5264a9539e64fdc2ee471e3d7f56c9d155e3a8ab46baa',after:'9b8539795cf326299b727f526a3b759a100ba52b3a419b8e945d24613fa3ce91'}),
 "apps/dashboard/src/app/(app)/events/page.tsx":Object.freeze({before:'acc33759fb8a4d56cf1e96615fa0bf775264316f58537c1b8342504ef3fec7e6',after:'7a01f1a03ab9053af8bf6acad206ed2d6f92e5879c03c90b7084b31a68d4c2d6'}),
 "apps/dashboard/src/app/(app)/experiences/page.tsx":Object.freeze({before:'78308d69e7674e1c8e182ee8c753a542a0f2a13020225f0699d06f48ec911dc2',after:'b80b0674dcd3afefcf75beb1b96cc715cf01852e2f8748afc9711555600b7668'}),
 "apps/dashboard/src/app/(app)/investor-snapshot/page.tsx":Object.freeze({before:'613298e3ff389d81e25174141f1d5d90173da51ac577c0849b877e1c339c1313',after:'f9e57bcb9386ee29ecafa6bd12806168dcc7a23eb195a1614eb611b7f7ccfeee'}),
 "apps/dashboard/src/app/(app)/leads-tickets/page.tsx":Object.freeze({before:'b549efd70e4026deb78088fd9dcaf08ad3672e662a1b04908dae133f3d3e7b77',after:'0f8e7681e01806f4bb2e0fa3c3b6a36891d51e841a3c20cf9a6a044997b5bf1c'}),
 "apps/dashboard/src/app/(app)/loading.tsx":Object.freeze({before:'09ba7fbbc819cecc598c88fa4b68afdd194578deb6f4b4aec8880aaf42da9443',after:'61e7d7e5fc9faea8ddd99240aca66f1cda4d4e09acf6f0f536bd8c95d0c2921a'}),
 "apps/dashboard/src/app/(app)/logistics/shipments/[shipmentId]/page.tsx":Object.freeze({before:'c7ce6b94b21e52ad5201d0b1f24b4d9d42cf003eacda50e677c642c9ebd2a219',after:'e56d9f42a1cc2ecc0f9d375874ce451de54661ce7c466a3dba307e7828e9a7d2'}),
 "apps/dashboard/src/app/(app)/loyalty/campaigns/loyalty-campaign-audience.tsx":Object.freeze({before:'479fe96dcb0a85f8743e90dce19d3ff206076953d5c254a64eaa3570ac002f5d',after:'9c960ccf1586b36d52de3002623f7a5aa8c0030508d44ae4a8f7d434ffd6c760'}),
 "apps/dashboard/src/app/(app)/loyalty/campaigns/loyalty-campaigns-client.tsx":Object.freeze({before:'edd60aecfa61e88535da081576fa42804d46d1958a732f07bcee7cb66eb2f13f',after:'52337bff0416b4e1476025d6784db60f144e0618b132d2826eecf0b95042e9a5'}),
 "apps/dashboard/src/app/(app)/loyalty/experiences/page.tsx":Object.freeze({before:'62f4c81d1a8e771a6d1d10053f0cd65db8d5e30a420d8706dd9d2de0554097e1',after:'2166d858da62765b25bfdef29b182211ebf592945d3a809db015d220bd2aed07'}),
 "apps/dashboard/src/app/(app)/loyalty/overview/page.tsx":Object.freeze({before:'6d57395ccb0c6da0f3da6be971567ded7ea60f8ced2322fdad0b662c952f7b5a',after:'8dc54ec31306e42b99719c0a1ed39d416d0fbc66ce70cd83741578f232c4880a'}),
 "apps/dashboard/src/app/(app)/loyalty/page.tsx":Object.freeze({before:'404ed711c6f2920567405392cc65d1a321be479a5c0a44addae7652688bbf1bf',after:'4fab77bf98c53fe123f00fb6a42cca406b63edc98bb05bfd4f7b3e216f5c2ef5'}),
 "apps/dashboard/src/app/(app)/loyalty/rewards/rewards-client.tsx":Object.freeze({before:'d804252a53d123b9b191ccf9cef73eccf3ea2ba47005a4e67599fa3187b65ce4',after:'031a4941db778872da86e260909c4156bd4151a90a910b35ac161e4f1dc76d3d'}),
 "apps/dashboard/src/app/(app)/offline/page.tsx":Object.freeze({before:'4fd5021236673bc68ac7281648d399ca5fa11cf9f6a5f4240b8cfffca43f20a9',after:'a129e7c7c3bcc647391359d44a0033ac4aff8e3e70cc46ca7f23a71571ac8018'}),
 "apps/dashboard/src/app/(app)/onboarding/page.tsx":Object.freeze({before:'bd3bc258b8e25a294b0596fb195786f2e3a2e7f85d4e20b952fcd4bfb6b12084',after:'32aa192fdf074746d004e58fd309c531ebdce3a433f0c4a44783f13a88f78520'}),
 "apps/dashboard/src/app/(app)/page.tsx":Object.freeze({before:'9a27a81b5f0edaaadd910ac6bc6cb7223791dcafb40c9159a4393bfe1e891d77',after:'bdd344b9dca47c15be4ace7d7abb4b45dfe137c41e6a7eec0e755ae7352b1bfd'}),
 "apps/dashboard/src/app/(app)/proof/anchor/proof-anchor-composer.tsx":Object.freeze({before:'37e35733dce8624a952f461b400f805b52205b3a7b503ab27b63c1d376be69c2',after:'eb2f1c8e49aadb1b939042f50846a90ee655ba3d0917330f9b110880a5b18628'}),
 "apps/dashboard/src/app/(app)/proof/page.tsx":Object.freeze({before:'7c0779123f47471107ac7abf011a20888ce6e0e8b276e46cc028d63e178ade4c',after:'ad449c34b67963b94a8e6858e3c19decd6500d1d44d254931b30bbc928427cad'}),
 "apps/dashboard/src/app/(app)/risk-analytics/page.tsx":Object.freeze({before:'df0b00d035c9a468bf7266bf7ed1ce36dd01b627a90fb74a97ff07fd81ec18de',after:'b79f8ccd5622c9048d20becf3dd2ba11c455e169294e85803221b2d1b1e5fb72'}),
 "apps/dashboard/src/app/(app)/sdk-vision/interactive-guide.tsx":Object.freeze({before:'d0e76f15b7269a7474ae4e38efefd28a80e1661201aeebdfe2191ddf8094e749',after:'bfe73452e1383a31022a679dd23dd035b0178394b6951d0a3934b45c4faf7fb3'}),
 "apps/dashboard/src/app/(app)/sdk-vision/page.tsx":Object.freeze({before:'a9dc11e4e38b93936951915ecddabcc5fdcbabc961ee451d63ab895abaf32003',after:'a86e7176bd6c10dcb64953aa22128f54877258f4d4055bb1930cbef150ab4d89'}),
 "apps/dashboard/src/app/(app)/settings/page.tsx":Object.freeze({before:'6a413217f77d77cf6b00adac8bb93ab748850295bb2106e719e16193f539cc22',after:'63e0ba953735ce7e0e6abd3e2f1a73243fe232246d1d4e4ae94a220e215d4797'}),
 "apps/dashboard/src/app/(app)/subscriptions/page.tsx":Object.freeze({before:'8c27a92d6cfeda86d16121a6a29e4413a76471276c7b1969dbac72e8ec177886',after:'86fad1a07aadab6d75672b53fad2bdf3639b8093b8ee65a1afca1f1337288220'}),
 "apps/dashboard/src/app/(app)/superadmin-network/page.tsx":Object.freeze({before:'44419da152e69c3120c01441d502a0db99c38ec16474bc003bec7828b69111ae',after:'0cdc6a6baa39788e6265a74822111eb87675d7276450fc7228529ce823295b71'}),
 "apps/dashboard/src/app/(app)/tags/[uid]/page.tsx":Object.freeze({before:'7dc6dade4e8c9e2f9d4ed02d50db049b6114b00041d1ed5d7859ccf999b8b887',after:'b502545ffb141b09028272e79c1edeff41905cf9536726c02af28ef8b1c28e57'}),
 "apps/dashboard/src/app/(app)/tags/[uid]/tag-lifecycle-panel.tsx":Object.freeze({before:'5128a9acfca8841499a4208212e23cc4d451fa902cb98dbb29335f906f42e924',after:'958f15daebe533b6d3f599e5ddc37809aea0c8873325af8a8f34ae55f91002a0'}),
 "apps/dashboard/src/app/(app)/tags/page.tsx":Object.freeze({before:'51b21f24c893a6264ef0cabd44f71eff2f96ed422795c6b71f3da81a8d86c01e',after:'6ade1e4971b34d295a959089eb6d694fe0009ddac97ab34a23b6cc428c0141b7'}),
 "apps/dashboard/src/app/(app)/tenants/[slug]/page.tsx":Object.freeze({before:'63cb678aca7a4eba72cf34cb6c813aabf63daa536792307a0da32b7d794315cb',after:'029eab5fa277772e57ac045348e04f31004f428cb3dff883bbf9bf036bfd40c2'}),
 "apps/dashboard/src/app/(app)/tenants/page.tsx":Object.freeze({before:'8130f23ee944523cdf4eb05b6c7acd83d34eef649eb5abb8169a027cd48eff62',after:'64cf578c4c113134b88ab17ee6983f4ec15f3669e1165291aff1479381ce1f01'}),
 "apps/dashboard/src/app/(app)/tokenization/page.tsx":Object.freeze({before:'45b299219c521c936fba170a505e3a36ff3862b965f299bf5ef1def09009d108',after:'261d3934de51422c0bd913a29980642883f11ddd2339f7cbe138b498d4d33b3d'}),
 "apps/dashboard/src/app/(app)/users/page.tsx":Object.freeze({before:'8256c084b9c4bb64acd9b4531de4ffeb6b304fe093036ed41c72be2a47f5d47f',after:'c787c75c73b6c7686b68d753e1178e324d8603e5d137246784af8422acbad211'}),
 "apps/dashboard/src/app/_components/event-table.tsx":Object.freeze({before:'dbd7ee9f7e96993c2e83625ba307473c58087041975af2069d3d555e13ce113a',after:'1d588d8ac59d0b398d0fdd39ef7ab75ccfa14e613b52d24678c4c1b8b8b73275'}),
 "apps/dashboard/src/app/api/admin/[...path]/route.ts":Object.freeze({before:'978ca471ba17573c4bff8b34eb1ea8ad2a2789c6105d8930f24c1bea4af5e409',after:'e63917bbfc17c01688d940e6bcd405676fe4bec0e6deea5991782da07bccee0f'}),
 "apps/dashboard/src/app/globals.css":Object.freeze({before:'c7dca4f159cb4cc69db1abcf4c8c1f1c6c1666560631c6039033568470e18ae8',after:'39f98a85fdc0d193b8b5a57de7b545975c1b04c74e5e8ce519aaae6b18f662c5'}),
 "apps/dashboard/src/app/register/page.tsx":Object.freeze({before:'42a1e45b6efad594e6fe7852142a62f4515054f342f6db4e8ab6d7163ccb4d06',after:'21ecd40bb2686c6a7477271d12d438f77267386519f3cd3ab02020721ab72b10'}),
 "apps/dashboard/src/app/session-recovery/session-recovery-client.tsx":Object.freeze({before:'10570b3bbb78858e494d5805398b856063750a121077d0e3895660fafb7c2f17',after:'cde855082a06d916e7db99476fb817e00006f4e6310c7b9945ee17a21126bf22'}),
 "apps/dashboard/src/app/sign-in/[[...sign-in]]/page.tsx":Object.freeze({before:'63c9cd2be811556a79849b147f26e74422d021d98e0d5e516277562a8cd0cfbd',after:'24f8f74b2efe5399782a912ee8ceafd6017e110582c1d11e5a86a7addd25930f'}),
 "apps/dashboard/src/app/sign-up/[[...sign-up]]/page.tsx":Object.freeze({before:'918d704f84caaefde771b1b2ee75d2e9b4a7ebfd4633a0bec4ec1162ee7641fa',after:'ec11c78a6476b92a2cd7bfce4d36150fbf887e515161ace0db9b834f1007f5bf'}),
 "apps/dashboard/src/components/analytics-panels.tsx":Object.freeze({before:'708f7710c7bb7dceb6ce1c0c54eeec2f39b28c8ac09f88a7361558cec7ed5986',after:'c852a650b1045f69a7cc13615aa9ab488b85673658f0aa97ccfc76daa5377bce'}),
 "apps/dashboard/src/components/batch-channels.tsx":Object.freeze({before:'db1e949589eb529fbcfb5b20da3190f96f9e691d57d798ed27a48314bc3fc75c',after:'f7cc8bb57fde31cc7b6ffa608fcfd6fe1008ac43cf7781d550be1b18fd6c2ed6'}),
 "apps/dashboard/src/components/batch-dossier-readings.tsx":Object.freeze({before:'d2f66097bda78f7fbe80a5ed9080b1f4d911895b78b81476bd206fa18f0a62af',after:'af1934a68b53048e833ea88832bace1112e41ddcaff2e42ca8fefafd61fef217'}),
 "apps/dashboard/src/components/batch-dossier-shell.tsx":Object.freeze({before:'10ee04e01452770c40e578ed15eab4a4adabc2aa8422a004c5d4c6b2240b7bd4',after:'2b14ef8ab03e27bb4d590c38ea4999620036d942ca62efa9a37dfb06ec8d2468'}),
 "apps/dashboard/src/components/batch-sun-validator.tsx":Object.freeze({before:'4b1ec2766c83505ef2ca12bf0554c9741bb80ec05c4ba02dca81dc3830e83c4d',after:'b914f6d2d053ba8a31bbd674cbd721da69b8fe6c63a1f274fdfc6db4436c8d56'}),
 "apps/dashboard/src/components/batch-workbench.tsx":Object.freeze({before:'12aa3c3029a6ab01e359bf3c454db9ac09e9b388de352d6e0de7c030050d671d',after:'e7b39d0113545e516a46af9afcbec21283500214e39df632522ba37ad369b898'}),
 "apps/dashboard/src/components/charts/risk-radar-chart.tsx":Object.freeze({before:'b707e6d4b2b0ec20c5067de2030fe4a6c607ab3b208a4b136998ec8a5c927077',after:'8fc1463ae8800b9b80dad6acad67d6b753f60b6f933101b5072ef7b000abb228'}),
 "apps/dashboard/src/components/charts/tap-velocity-chart.tsx":Object.freeze({before:'a6d1abc72dbef77a1f1b139c999a075b5d49c94042e3543457e390875ac6c307',after:'d4c905e72d41291cee202c70da26087a8005cadf8f4f0632f2f216e4486f5320'}),
 "apps/dashboard/src/components/charts/top-products-table.tsx":Object.freeze({before:'23a92619f2f2062007f723aabc07d5670675415f0f104278b0bb5b6c9c41e543',after:'0389d47e5decb8b35ad33d95cebeddcc3ea626264f9075ffc57f8937df6c3717'}),
 "apps/dashboard/src/components/charts/trust-funnel-chart.tsx":Object.freeze({before:'9516abb75383193c59784d8535afadf4facac6ac7b2ff5aa51ecbe5a4db278bb',after:'258649be1f54fbdcf0207be60f8e0c26b2742739f8f59bf614c8d1127e29fe64'}),
 "apps/dashboard/src/components/consumer-network-demo-summary.tsx":Object.freeze({before:'9de08e00fd0fa1a5b139cff5775852bc6d76bc0c80968cc92f13ee8143eccfcd',after:'22848e3e2d2cfe045d9f9c88fc9d183f681b86524741c704fa1c8ca72ca5c374'}),
 "apps/dashboard/src/components/control-room.module.css":Object.freeze({before:'31a82dd29d9f9c232c8795b47b7d8b499fc0b7603abbdc9f9d1cdefc74c387b4',after:'1358737c8ce5400fa51692366544858f974f9dcdd82bad09eee84e5a6618bc86'}),
 "apps/dashboard/src/components/crm-window-activity-panel.tsx":Object.freeze({before:'2cfffd1ec9e2cfd63e8f9f597f3fb74b7dc5ade671cba8f6d12b618817fa0902',after:'5b3cec9368f4357551dcb4e3f1ab6fd0c6a61830a2979a97bcbd58ccdcb24ca7'}),
 "apps/dashboard/src/components/customer-growth-command-center.tsx":Object.freeze({before:'e4ad7aaa7616735a29f33beb5a03e27241ea3a13ff445e9451623e57ad1427b5',after:'eecce6a112dc81acd4785b8f23a391ba5b367a058d431782cbe16fa1a4e4376b'}),
 "apps/dashboard/src/components/customer-member-timeline.tsx":Object.freeze({before:'e50798370e09f0fd8d788d3ded2fc9220a02f62dbc9694e849ef8239ccdf5569',after:'d3eab458aebb8a02d9230df9643bd52c50154612f6021525461b4d831747db6b'}),
 "apps/dashboard/src/components/customer-signal-timeline.tsx":Object.freeze({before:'36fffa2c4a84526ee002fd012c8e8b6c2effdbad663aa202b70cdf94b78b1968',after:'955ea701e39395d4e705c2260a3dd0d606c7f0b2ad544d0ba64969043f322553'}),
 "apps/dashboard/src/components/dashboard-home-client.tsx":Object.freeze({before:'930cee79aba101303ab27048a2aad544ee0c73bfe535dd2394cc4a7688d8cbd4',after:'af8dc4b07f3df3182cebf48ea5851e48bbbceca934064d10925d4afc985d7cf6'}),
 "apps/dashboard/src/components/dashboard-shell-header.module.css":Object.freeze({before:'6d6b67b74bb48971dabd52348a1f759f0b540b7379a48597ed9ece65cfd7b05f',after:'67f53980f34c4319cb1f174eaca79ccb5195d232a24d034000094d09dc2c0046'}),
 "apps/dashboard/src/components/dashboard-shell.tsx":Object.freeze({before:'708590d7cd86d201dbac1afe72c0ba0bd0471231e3a6eec4da9549e458b2dfdb',after:'60f89cd4a35828aec510b367c36e0aa43c1e95ed6bdcd5864d1c9f29be02da6b'}),
 "apps/dashboard/src/components/demo-ops-map.tsx":Object.freeze({before:'5b188dccab4dc346ee750429e643e6658907148a3079c5dffa57b373b6a89423',after:'f7c665a88ab7dd1bdbb5036bf7587eb5d8a7ba54f403da3fcebbfad43aa98ed0'}),
 "apps/dashboard/src/components/demo-public-experience.tsx":Object.freeze({before:'73ceec4ab03a76b9728b4055a1367b8fb32c0a2a619025a2c9c3424ebb90a311',after:'ebdaa4d6bdb1e4631dea4ddf1e59a9b39465ff6b1f06df24d987267dc0ed6391'}),
 "apps/dashboard/src/components/enterprise-role-catalog-control.tsx":Object.freeze({before:'14bbe5cbd03c48070d2213876cd66ca63d297f960090bc829edc4f416fb3596b',after:'785289f87480a3544d7ebc9317f6a861a3129ef2d5d6eca0b40474f3e1a1af67'}),
 "apps/dashboard/src/components/executive-realtime-crm.tsx":Object.freeze({before:'f2252065e89358f1cec776fa522fdc66116fb1b97f542e7d229cf6014902545a',after:'79c39fbd40a32f99ee95a2108b305837ed03356cc2591a0c3d78514263108c0d'}),
 "apps/dashboard/src/components/forgot-password-panel.tsx":Object.freeze({before:'6291a9893e9fa4265ca1c5d5a1ff07bd2f39e088201e6dc5b7b36ff98bcec64d',after:'ef3fdeb6813207fe71037b671463aa5060d677b3c78d5d9897db98bd16629e71'}),
 "apps/dashboard/src/components/integration-kit-console.tsx":Object.freeze({before:'0305e5dac0f5832e72d628447c83ca13f9928a68fa86d1b854d2b0c4d2e916f6',after:'6f8e850051c2bbbaaec72525c66694186d4ef375ae633fb2c32e0f85a6b5903d'}),
 "apps/dashboard/src/components/login-form-panel.tsx":Object.freeze({before:'2a2d79f86da84928efc97e073ca5794a09b94f4f217ee65dfe20ba9f14dfa319',after:'89c526e7de4135606997c3d395d81781f0ee497b93bfca570e8dd74abe9cc8e7'}),
 "apps/dashboard/src/components/logistics-workspace.tsx":Object.freeze({before:'3299024b8e68e299b4d696b74c584a126b1e4c0f7556531fa0980281e6b9a64f',after:'703644776e739c8d3ab790d19fa803c324c3162a43ace152ce1a639d8754a520'}),
 "apps/dashboard/src/components/mfa-settings-panel.tsx":Object.freeze({before:'ac04d764712f8542f437cd2bdf70f872852b36f33138ec8c118a2eb454bc63e1',after:'b13646202e3c3fc424fc2466671aa813cab2f4396effc3af8eae9101cfd63b83'}),
 "apps/dashboard/src/components/multirubro-ops-panel.tsx":Object.freeze({before:'da031a6cad0067ead137f082a8558d4e5c65768f96e14821c10bf5cd04412aa5',after:'53b683d506ea0bd948c0a3aaa88658febd1d4524525aa75b7d64ecfbb85b1f8f'}),
 "apps/dashboard/src/components/onboarding-setup-wizard.tsx":Object.freeze({before:'70106c0fcdf4e82d1aceae86fd307a3080e640a3ebd26876bd374352b5c6e080',after:'2e4f65cabfe26fba3c3b9d041aff678b994b48da5e621261675da5e82038123d'}),
 "apps/dashboard/src/components/operations-workspace.module.css":Object.freeze({before:'5ea48f89b0868f46c18a883c5377b50413ea7fb25f82298fe9e649d71db4814c',after:'b85fa87e6d27794bc69785b90a952c0200cbd39f4ea8278beb8d932d7ae4256d'}),
 "apps/dashboard/src/components/ops-command-center.tsx":Object.freeze({before:'f0e8d859ac2e880b2629ba173770344dbd42a11910c1b7c52571cca0ed42ce99',after:'3bde51f5732de3f47ddab9a8a022dc5de3b51f223ed3526c6084eba3a8e0d385'}),
 "apps/dashboard/src/components/physical-map-workspace.tsx":Object.freeze({before:'3b4bbdaef9ae5eeb2243c1376b749c19ca9cab9f4021693602ca327c0e02ff2c',after:'df66a3a9cf3f8ed1413ddfb4739c21fb4c421c0b85dafe2bbba908313fa29670'}),
 "apps/dashboard/src/components/physical-taps-command-center.tsx":Object.freeze({before:'4bda9a17d5d5fd61b86240d93cc28dcd17ec51c0d64090e84947428428249133',after:'6530fe5f80ce5c26eb362305303f65ce4283cbf715a41f5c0d8b054d31165d41'}),
 "apps/dashboard/src/components/pilot-launchpad.tsx":Object.freeze({before:'77c685d06bed0ee2e1be32343c43345f40ea09e2449c9a1b9bfe899cac76ca35',after:'d9f7e6f8ec31274f671c17d5abb1fe9ae805347a74f0aea24910bdf7a780ae71'}),
 "apps/dashboard/src/components/product-asset-bank-panel.tsx":Object.freeze({before:'d9f5300393486eaacfd112d2d75584691de07e6e1d78474e02582ed4fde1d0db',after:'f25f7b3cae0ec146eaf86f8376fb7dcaaf8373ad58e34eeebd2b849f05e0d5aa'}),
 "apps/dashboard/src/components/real-ops-map.tsx":Object.freeze({before:'6211dcbec6b47431c906a7d40612b84567ccadd749a9b53910b3777ab3572587',after:'e9f7adfe0bf01c749728edd7ae71ef478a776c9dbf1eb1b85e4366bf1061cc76'}),
 "apps/dashboard/src/components/realtime-maplibre-map.tsx":Object.freeze({before:'00a1bb8b83e854333c4a27e0c0bf73f3149cf3c47db6649584f2f42ef8806d88',after:'f2bf858816a3b8e72c9c70fdc877d433ecaca875c4ebac8b74a2cc8d1bae8f71'}),
 "apps/dashboard/src/components/realtime-ops-monitor.tsx":Object.freeze({before:'291a8e75835a743bd162ed3950193a1b28780241b43d4518265c36450cc6c0d7',after:'3f9bda03642c643adbba4e71cc3c1fc3b95eed4e328d99db289382e6bbf64b8d'}),
 "apps/dashboard/src/components/recall-reconciliation.tsx":Object.freeze({before:'68e47ea1ebf2c15288670399276e8d481186d16954259bf00627240db61fb7ad',after:'b09d64d18cebf3f8a1433dc8d1498266e32479ab2dcd6b2c14754d5b37caffa7'}),
 "apps/dashboard/src/components/sdk-admin-console.tsx":Object.freeze({before:'f985f6a711f0ba6fecf46d66325324202498c772179e31cdc7a31899acc869eb',after:'2c9b2ef84bfc3454b14141c7f3f446d5f460cfcd6fdd4712240b84f06dfe62bf'}),
 "apps/dashboard/src/components/secure-dashboard-logout-button.tsx":Object.freeze({before:'116a5666ebd74f1015ff485d4e581aec6fd136fef90de6a13015ef26e4a1263a',after:'992e9d32265b8858a094cd164162b8403e02e58d87f13720d82f663df8cf9b53'}),
 "apps/dashboard/src/components/secure-delivery-ops-console.tsx":Object.freeze({before:'b5b186cecbb52613fd2178172349d98e1460608e13d12ae8956adc05f04bca57',after:'85e0aac330bed40863b6c92e26afa303eab8400f4ba1ec3595bf5ab10ad30f67'}),
 "apps/dashboard/src/components/supplier-order-console.tsx":Object.freeze({before:'22bd3c1e23706ac11e3b1157e175f4fc735c680d18aafccc22c8145b8726eb86',after:'851bc5ed7a588e680d576f796415b8670fb39bcdcae194b61995043e253bd384'}),
 "apps/dashboard/src/components/supplier-production-acceptance-panel.tsx":Object.freeze({before:'2405e64fbbefb9d2a5540ffbd0cc214c404d6359abdf9e02742bc57d9b27f50c',after:'428eb48bf4ead0e24317812afd79365dc96935406077679b1384807bcc2d5c8a'}),
 "apps/dashboard/src/components/tenant-account-menu.tsx":Object.freeze({before:'1dbd4ca3e27d81ed5e886cc903695706004b125b9a42e46dbbf364a8d8c49242',after:'ba00fead603979d6d0166f468db40b5d8475d266276218d180d82d346f90a668'}),
 "apps/dashboard/src/components/tenant-engagement-panel.tsx":Object.freeze({before:'13ede797d98b0e5bc6b644d16e06b18fcc969a537d70b5e7ac2db4a284f10d42',after:'9d0c47b3de1481a3095a2233e3fcb33d9cb0f852f5ea2a9f5e93ef2466a03775'}),
 "apps/dashboard/src/components/tenant-marketplace-workspace.module.css":Object.freeze({before:'48db2926a9ff61f394b3d2817f9d0f265aa12691420061e240df7b458789fd04',after:'0b77871174857feb0788a64314d8911b5f495f0c0590ec86249da03e27b7ea73'}),
 "apps/dashboard/src/components/tenant-marketplace-workspace.tsx":Object.freeze({before:'6f4c7b541eb663acfd6ba0d2c0a948eace1220e64d4952677ff612baa64b055d',after:'767c9af243d91d340331aba6036855081a4f5bc20a54d9e9f767981b3ec80224'}),
 "apps/dashboard/src/components/tenant-vault-browser.tsx":Object.freeze({before:'993d286565512c71c25677a3c01d5eaeef576723f048e76500991ec503af84f8',after:'188b072176824b340f0cdc0c8cf5444fa02faa04c8fab6da6348d7b624b5241b'}),
 "apps/dashboard/src/components/tokenization-queue-panel.tsx":Object.freeze({before:'80d72470864b70445713dc98d696ef945ec93d47c54e0e67ecb066bbaadd937c',after:'6f4da62f59ee2ec91270e15a3c665035f60154dcffea9e0bc860d942192a9e43'}),
 "apps/dashboard/src/components/user-management-panel.tsx":Object.freeze({before:'df522a08dba0cbfeb7fb32d60e1eaf2ae364aadf343ac4abf096503f4aa50f53',after:'6b80cc613b5a746ba4ce5c7bc5a692f0f0f101df450aaa3195e3e675b3bc7dd3'}),
 "apps/dashboard/src/components/verified-experiences-panel.tsx":Object.freeze({before:'6ddffe7a524047c97de9c8c71f564bd1f28e32cf5e9e5c397d4eb27f3a01c2a9',after:'ecb40d6270360b7acb9754afc8948a144610ffa34a93fcbf712bb867b27531cc'}),
 "apps/dashboard/src/lib/batch-dossier-model.ts":Object.freeze({before:'319e3cb6c26a4af773dcc7e3e883f11358c31f0df961ef28efe3ac44090911a1',after:'85d53acc1643576a76af79b963eee3bebbc4b77660eea28ce6aa18c60b9e88b4'}),
 "apps/dashboard/src/lib/batch-workbench.ts":Object.freeze({before:'1d6efe30e2aa9629ef0044e2e3a0e0bd73d78b1b36dd8612cd1801f51d7a321c',after:'00f38b2418c0910fe8a9445ca4b73803420b77261562ec5922c3163eb444ec23'}),
 "apps/dashboard/src/lib/consumer-network-overview-truth.ts":Object.freeze({before:'252baaa66ca1b6a8726ef1b36e46061e078ace8178791c1bdc631aaaa497ef90',after:'75b36d2ca117628e939168e587649116a33c3c5b345776b8142b48d876558269'}),
 "apps/dashboard/src/lib/crm-window-activity.ts":Object.freeze({before:'034cb2188891dbcd02b1d4ad94ca0355cf19ae3e1b559f1134564913b964b237',after:'4b4ecee1d722b96bdbc7ecfb441fbadcff7c22d169ade9e8143975f276fcef71'}),
 "apps/dashboard/src/lib/dashboard-content.ts":Object.freeze({before:'a110e57127755828b4b27ec927235344c5d4680903d74fe02a445d4d70dd7438',after:'4537275f69b9ab5d483fa9eff8c8907128bbecf56b001c7755b3beaf76d80c06'}),
 "apps/dashboard/src/lib/dashboard-task-navigation.ts":Object.freeze({before:'37450ec2a4897e6cf7ff6b801498288e16cd0f888f76e4b3ca1bfdee004d6163',after:'7ca373f63d3a0c2fff2f050a0cc8cbd82118b3095e21344db43f8331d4813b3e'}),
 "apps/dashboard/src/lib/permission-policy.ts":Object.freeze({before:'57eab8597c1be95e611f41590e9008aeb957b6e83423384501ebecbe574951d3',after:'73a4c25dc8b5ed7196fb42802b644b985f5fd8639f62dfc007f711bb34025d7a'}),
 "apps/dashboard/src/lib/sdk-developer-experience.ts":Object.freeze({before:'fe6be8a6dc4a57b0201f6f8320f0824b14f858d53c871771ae672f68671d8022',after:'40581f9e9a37dcb4bcc73b92f033dfcc688bf75f1fc579f3d2cfa4fd7172585c'}),
 "apps/dashboard/src/lib/tenant-engagement-view.ts":Object.freeze({before:'36571de3cd0f2c95b74b926a7c863d2cd8a336c1b02bb2e0505c7dee24f7747d',after:'16d18027fa0e380f447a49d55b214573059e68d9c79a4a63090c8e21ec6c2201'}),
});
export const OWNER_PILOT_ADDED=Object.freeze({
 "apps/dashboard/src/app/not-found.tsx":'c71d7c1372d97f49264a3ea2758e504037a0ca31c581c69d79c1355b805f34e7',
 "apps/dashboard/src/components/account-setup-checklist.tsx":'0996eb8b9470e16a2b66e90ed730db85647eced400e7cc5982774b43e2c51775',
 "apps/dashboard/src/components/crm-charts.tsx":'b46c0e15058455db87416c4b7a6cf2a4c14d72d74c74ddedf9d5484e5216436e',
 "apps/dashboard/src/components/experience-moderation-actions.tsx":'d3d46c2ba729bef2b716b756bb181801e00013224b7f4d54236c1ab73703a721',
 "apps/dashboard/src/components/product-photo-uploader.tsx":'5562670a3eeef214dd13b10e644470ebba90f4c886c9a448a2a11726e524b4ca',
 "apps/dashboard/src/components/trend-stat-card.tsx":'f5ac1071a4f895231433b633302f32ab8be0f3065f5b271969c9430e77b8906b',
});
const repoRoot=new URL('../../../../',import.meta.url);
const sourceHash=name=>createHash('sha256').update(readFileSync(new URL(name,repoRoot),'utf8').replaceAll('\r\n','\n')).digest('hex');

export function ownerPilotPriorHash(name,actual){
 if(!Object.hasOwn(OWNER_PILOT_CHANGED,name))return actual;
 const pin=OWNER_PILOT_CHANGED[name];
 // Sólo los bytes exactos aprobados se traducen a su origen; cualquier otro valor sigue a las capas
 // siguientes, que lo comparan contra el inventario histórico y lo rechazan si no coincide.
 return actual===pin.after?pin.before:actual;
}
export function ownerPilotPriorInventory(actual){
 assert.equal(new Set(actual).size,actual.length,'no duplicate source paths');
 for(const [name,expected] of Object.entries(OWNER_PILOT_ADDED)){
  const count=actual.filter(value=>value===name).length;
  assert.ok(count<=1,name+' at most one owner-approved addition');
  if(count===1)assert.equal(sourceHash(name),expected,name+' exact owner-approved addition');
 }
 return actual.filter(name=>!Object.hasOwn(OWNER_PILOT_ADDED,name));
}
