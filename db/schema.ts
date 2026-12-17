import {sqliteTable,text,integer,uniqueIndex,index,primaryKey} from 'drizzle-orm/sqlite-core'
export const members=sqliteTable('members',{
 uid:text('uid').primaryKey(), email:text('email').notNull(), nickname:text('nickname').notNull(),ref:text('ref').notNull(),
 status:text('status').notNull(), joined:text('joined').notNull(), changed:text('changed').notNull(),
 share:text('share').notNull().default('[]'), totals:text('totals').notNull().default('{}'),
 guidePending:integer('guide_pending').notNull().default(0),
 revision:integer('revision').notNull().default(0),journal:text('journal')
})
export const owner=sqliteTable('owner',{slot:integer('slot').primaryKey(),uid:text('uid').notNull()})
export const accounts=sqliteTable('accounts',{
 uid:text('uid').primaryKey(),email:text('email').notNull().unique(),
 passwordHash:text('password_hash').notNull(),created:text('created').notNull()
})
export const reports=sqliteTable('reports',{
 id:text('id').primaryKey(),author:text('author').notNull().references(()=>members.uid),
 day:text('day').notNull(),stats:text('stats').notNull(),updated:text('updated').notNull()
},t=>[uniqueIndex('one_report_per_day').on(t.author,t.day),index('feed_day').on(t.day,t.updated)])
export const cheers=sqliteTable('cheers',{
 report:text('report').notNull().references(()=>reports.id,{onDelete:'cascade'}),
 actor:text('actor').notNull().references(()=>members.uid)
},t=>[primaryKey({columns:[t.report,t.actor]})])
export const posts=sqliteTable('posts',{
 id:text('id').primaryKey(),author:text('author').notNull().references(()=>members.uid),
 body:text('body').notNull(),tag:text('tag').notNull().default(''),created:text('created').notNull()
},t=>[index('posts_created').on(t.created)])
export const postLikes=sqliteTable('post_likes',{
 postId:text('post_id').notNull().references(()=>posts.id,{onDelete:'cascade'}),
 actor:text('actor').notNull().references(()=>members.uid)
},t=>[primaryKey({columns:[t.postId,t.actor]})])
export const postComments=sqliteTable('post_comments',{
 id:text('id').primaryKey(),postId:text('post_id').notNull().references(()=>posts.id,{onDelete:'cascade'}),
 author:text('author').notNull().references(()=>members.uid),
 body:text('body').notNull(),created:text('created').notNull()
},t=>[index('post_comments_post').on(t.postId,t.created)])

export const widgetLinks=sqliteTable('widget_links',{
 uid:text('uid').primaryKey().references(()=>members.uid,{onDelete:'cascade'}),
 digest:text('digest').notNull().unique(),
 state:text('state').notNull(),
 expires:integer('expires').notNull(),
 names:integer('names').notNull().default(0),
 pendingDigest:text('pending_digest').unique(),
 pendingUntil:integer('pending_until'),
 pendingNames:integer('pending_names')
})

export const pushDevices=sqliteTable('push_devices',{
 endpoint:text('endpoint').primaryKey(),
 uid:text('uid').notNull().references(()=>members.uid,{onDelete:'cascade'}),
 p256dh:text('p256dh').notNull(),auth:text('auth').notNull(),
 lastDay:text('last_day').notNull().default(''),
 retryAt:integer('retry_at').notNull().default(0),
 attempts:integer('attempts').notNull().default(0),
 testAfter:integer('test_after').notNull().default(0)
},t=>[index('push_by_member').on(t.uid)])

export const groups=sqliteTable('groups',{
 id:text('id').primaryKey(),
 name:text('name').notNull(),
 ownerUid:text('owner_uid').notNull().references(()=>members.uid,{onDelete:'cascade'}),
 inviteCode:text('invite_code').notNull().unique(),
 created:text('created').notNull()
})

export const groupMembers=sqliteTable('group_members',{
 groupId:text('group_id').notNull().references(()=>groups.id,{onDelete:'cascade'}),
 uid:text('uid').notNull().references(()=>members.uid,{onDelete:'cascade'}),
 role:text('role').notNull().default('member'),
 joined:text('joined').notNull()
},t=>[primaryKey({columns:[t.groupId,t.uid]}),index('group_members_uid').on(t.uid)])

export const groupChallenges=sqliteTable('group_challenges',{
 id:text('id').primaryKey(),
 groupId:text('group_id').notNull().references(()=>groups.id,{onDelete:'cascade'}),
 title:text('title').notNull(),
 startDay:text('start_day').notNull(),
 days:integer('days').notNull(),
 tasksJson:text('tasks_json').notNull(),
 createdBy:text('created_by').notNull().references(()=>members.uid),
 created:text('created').notNull()
},t=>[index('group_challenges_group').on(t.groupId,t.created)])

export const challengeCheckins=sqliteTable('challenge_checkins',{
 challengeId:text('challenge_id').notNull().references(()=>groupChallenges.id,{onDelete:'cascade'}),
 uid:text('uid').notNull().references(()=>members.uid,{onDelete:'cascade'}),
 day:text('day').notNull(),
 doneJson:text('done_json').notNull(),
 points:integer('points').notNull().default(0),
 updated:text('updated').notNull()
},t=>[primaryKey({columns:[t.challengeId,t.uid,t.day]}),index('challenge_checkins_user').on(t.challengeId,t.uid)])
