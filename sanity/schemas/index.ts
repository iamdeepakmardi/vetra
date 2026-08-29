import { organization } from "./organization";
import { company } from "./company";
import { job } from "./job";
import { candidate } from "./candidate";
import { application } from "./application";
import { interview } from "./interview";
import { user } from "./user";
import { paymentRecord } from "./payment-record";

export const schemaTypes = [
  organization,
  user,
  paymentRecord,
  company,
  job,
  candidate,
  application,
  interview,
];
