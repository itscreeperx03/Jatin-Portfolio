import { handleContactHttp, loadLocalEnv } from "../server/contactService.js";

loadLocalEnv();

export default async function handler(req, res) {
  await handleContactHttp(req, res);
}
