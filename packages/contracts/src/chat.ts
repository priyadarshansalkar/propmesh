// Draft shared contract: F02 ratifies, installs zod and runs typecheck.
import { z } from 'zod';
const ref = z.string().min(1).max(128);
const area = z.string().min(1).max(80);
export const Filters = z.object({area:area.nullable(),budget_max:z.number().int().positive().max(100000).nullable(),bedrooms:z.number().int().min(0).max(20).nullable(),property_type:z.enum(['apartment','landed']).nullable(),must_have:z.array(z.string().max(80)).max(20),nice_to_have:z.array(z.string().max(80)).max(20)}).strict();
const coarse = {area, beds:z.number().int().min(0),rent:z.number().int().positive(),relaxed_label:z.string().max(160).nullable()};
export const PendingCard = z.object({kind:z.literal('pending'),share_ref:ref,...coarse}).strict();
export const AuthorizedCard = z.object({kind:z.literal('authorized'),detail_ref:ref,title:z.string().max(160),...coarse,photo_refs:z.array(ref).max(10)}).strict();
export const Action = z.object({id:ref,label:z.string().min(1).max(80),kind:z.enum(['choose','confirm','navigate','refine','upload'])}).strict();
export const ChatResponse = z.object({message_id:ref,revision:z.number().int().nonnegative(),type:z.enum(['text','choice','property_results','property_detail','status','error','listing_draft']),text:z.string().max(4000),cards:z.array(z.discriminatedUnion('kind',[PendingCard,AuthorizedCard])).max(3),actions:z.array(Action).max(10),filters:Filters.nullable()}).strict();
export const Inbound = z.union([z.object({client_message_id:ref,revision:z.number().int().nonnegative(),text:z.string().min(1).max(1000)}).strict(),z.object({client_message_id:ref,revision:z.number().int().nonnegative(),action_id:ref}).strict()]);
export type ChatResponse = z.infer<typeof ChatResponse>;
export type Filters = z.infer<typeof Filters>;
