import {sqliteTable,text,integer,uniqueIndex,index,primaryKey} from 'drizzle-orm/sqlite-core'
export const members=sqliteTable('members',{
 uid:text('uid').primaryKey(), email:text('email').notNull(), nickname:text('nickname').notNull(),ref:text('ref').notNull(),
 status:text('status').notNull(), joined:text('joined').notNull(), changed:text('changed').notNull(),
 share:text('share').notNull().default('[]'), totals:text('totals').notNull().default('{}'),
 revision:integer('revision').notNull().default(0),journal:text('journal')
})
export const owner=sqliteTable('owner',{slot:integer('slot').primaryKey(),uid:text('uid').notNull()})
export const reports=sqliteTable('reports',{
 id:text('id').primaryKey(),author:text('author').notNull().references(()=>members.uid),
 day:text('day').notNull(),stats:text('stats').notNull(),updated:text('updated').notNull()
},t=>[uniqueIndex('one_report_per_day').on(t.author,t.day),index('feed_day').on(t.day,t.updated)])
export const cheers=sqliteTable('cheers',{
 report:text('report').notNull().references(()=>reports.id,{onDelete:'cascade'}),
 actor:text('actor').notNull().references(()=>members.uid)
},t=>[primaryKey({columns:[t.report,t.actor]})])
