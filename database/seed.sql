insert into "user" (id, name, email, role)
values ('demo-user', 'Usuario Demo', 'demo@terragestao.local', 'ADMIN_EMPRESA')
on conflict (id) do nothing;

insert into empresa (
  id, "razaoSocial", "nomeFantasia", cnpj, email, telefone, endereco, cidade, estado,
  responsavel, banco, agencia, conta, "chavePix", status, ativo
) values (
  1, 'Loteadora Modelo LTDA', 'Loteadora Modelo', '00.000.000/0001-00',
  'contato@modelo.local', '(00) 0000-0000', 'Av. Central, 100', 'Fortaleza', 'CE',
  'Gestor Demo', '001', '1234', '12345-6', 'pix@modelo.local', 'ATIVA', true
) on conflict (id) do nothing;

insert into usuario_empresa ("userId", "empresaId", papel)
values ('demo-user', 1, 'ADMIN_EMPRESA')
on conflict ("userId", "empresaId") do nothing;

insert into loteamento (id, "empresaId", nome, cidade, estado, endereco, descricao, "areaTotal", status, ativo)
values (1, 1, 'Residencial Primavera', 'Fortaleza', 'CE', 'Rodovia CE-000', 'Empreendimento de teste', 120000, 'ATIVO', true)
on conflict (id) do nothing;

insert into quadra (id, "loteamentoId", "empresaId", codigo, nome, descricao, ativo)
values (1, 1, 1, 'A', 'Quadra A', 'Primeira quadra', true)
on conflict (id) do nothing;

insert into lote (id, "quadraId", "loteamentoId", "empresaId", numero, area, preco, status)
values
  (1, 1, 1, 1, '001', 250, 85000, 'DISPONIVEL'),
  (2, 1, 1, 1, '002', 260, 90000, 'RESERVADO'),
  (3, 1, 1, 1, '003', 255, 88000, 'VENDIDO')
on conflict (id) do nothing;

insert into cliente (id, "empresaId", nome, "tipoPessoa", "cpfCnpj", telefone, email, cidade, estado, profissao, renda, ativo)
values
  (1, 1, 'Cliente Demo', 'FISICA', '000.000.000-00', '(00) 90000-0000', 'cliente@demo.local', 'Fortaleza', 'CE', 'Analista', 8000, true)
on conflict (id) do nothing;

insert into corretor (id, "empresaId", nome, cpf, creci, telefone, email, "comissaoPercentual", ativo)
values
  (1, 1, 'Corretor Demo', '000.000.000-01', 'CRECI-0000', '(00) 91111-1111', 'corretor@demo.local', 5, true)
on conflict (id) do nothing;

insert into lead (id, "empresaId", nome, telefone, email, origem, etapa, "responsavelId", "proximoContato", observacoes, ativo)
values
  (1, 1, 'Lead Demo', '(00) 92222-2222', 'lead@demo.local', 'WHATSAPP', 'PRIMEIRO_CONTATO', 1, now() + interval '2 days', 'Interessado em lote de esquina', true)
on conflict (id) do nothing;

insert into reserva_lote (id, "empresaId", "loteId", "corretorId", "clienteId", "dataExpiracao", status)
values (1, 1, 2, 1, 1, now() + interval '7 days', 'ATIVA')
on conflict (id) do nothing;

insert into proposta (
  id, "empresaId", "loteId", "clienteId", "corretorId", "valorLote", "valorProposto",
  "valorEntrada", "numParcelas", "valorParcela", "descontoPercentual", status, "criadoPor"
) values (
  1, 1, 1, 1, 1, 85000, 83000, 10000, 24, 3041.67, 2.35, 'EM_ANALISE', 'demo-user'
) on conflict (id) do nothing;

insert into contrato (id, "empresaId", "propostaId", "clienteId", "loteId", "corretorId", numero, "valorTotal", status)
values (1, 1, 1, 1, 3, 1, 'CT-1-1-DEMO', 88000, 'ASSINADO')
on conflict (id) do nothing;

insert into comissao ("empresaId", "corretorId", "contratoId", percentual, valor, status)
values (1, 1, 1, 5, 4400, 'PREVISTA');

insert into conta_receber ("empresaId", "clienteId", "contratoId", parcela, vencimento, valor, status)
values
  (1, 1, 1, 1, current_date + interval '10 days', 3041.67, 'ABERTO'),
  (1, 1, 1, 2, current_date - interval '5 days', 3041.67, 'ATRASADO');

insert into conta_pagar ("empresaId", descricao, favorecido, vencimento, valor, status)
values (1, 'Despesa de cartorio', 'Cartorio Demo', current_date + interval '15 days', 1200, 'ABERTO');

select setval(pg_get_serial_sequence('empresa', 'id'), coalesce((select max(id) from empresa), 1), true);
select setval(pg_get_serial_sequence('loteamento', 'id'), coalesce((select max(id) from loteamento), 1), true);
select setval(pg_get_serial_sequence('quadra', 'id'), coalesce((select max(id) from quadra), 1), true);
select setval(pg_get_serial_sequence('lote', 'id'), coalesce((select max(id) from lote), 1), true);
select setval(pg_get_serial_sequence('cliente', 'id'), coalesce((select max(id) from cliente), 1), true);
select setval(pg_get_serial_sequence('corretor', 'id'), coalesce((select max(id) from corretor), 1), true);
