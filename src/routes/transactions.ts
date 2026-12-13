import type { FastifyInstance } from "fastify/types/instance.js"
import { z } from "zod"
import { knex } from "../database.js"
import { checkSessionIdExists } from "../middlewares/check-session-id-exists.js"

export async function transactionsRoutes(app: FastifyInstance) {
    
    app.get('/', { preHandler: checkSessionIdExists }, async (request, reply) => { 
        const { sessionId } = request.cookies      

        const transactions = await knex('transactions').select('*').where('session_id', sessionId)

        return { transactions }
    })

    app.get('/:id', { preHandler: checkSessionIdExists }, async (request, reply) => {
        const getTransactionParamsSchema = z.object({
            id: z.uuid()
        })
        const { id } = getTransactionParamsSchema.parse(request.params)

        const { sessionId } = request.cookies

        const transaction = await knex('transactions')
        .select('*')
        .where('id', id)
        .andWhere('session_id', sessionId)
        .first()

        if (!transaction) {
            return reply.status(404).send()
        }

        return { transaction }
    })

    app.get('/summary', { preHandler: checkSessionIdExists }, async (request, reply) => {
        const { sessionId } = request.cookies

        const summary = await knex('transactions').sum('amount', { as: 'amount' }).where('session_id', sessionId).first()
        return { summary }
    })

    app.post('/', async (request, reply) => {
        const createTransactionBodySchema = z.object({
            title: z.string().max(255),
            amount: z.number(),
            type: z.enum(['credit', 'debit'])
        })
        const { title, amount, type } = createTransactionBodySchema.parse(request.body)

        let sessionId = request.cookies.sessionId

        if (!sessionId) {
            sessionId = crypto.randomUUID()
            reply.cookie('sessionId', sessionId, {
                maxAge: 60 * 60 * 24 * 7, // 7 days
                path: '/'
            })
        }

        await knex('transactions').insert({
            id: crypto.randomUUID(),
            title,
            amount: type === 'credit' ? amount : amount * -1,
            session_id: sessionId
        }).returning('*')

        return reply.status(201).send()
    })
}