import { PaymentMethod, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ---------- helpers ----------
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const money = (n: number) => Math.round(n * 100) / 100;

const firstNames = ['Maria', 'João', 'Ana', 'Carlos', 'Fernanda', 'Pedro', 'Juliana', 'Lucas', 'Camila', 'Rafael', 'Beatriz', 'Gustavo', 'Larissa', 'Bruno', 'Patrícia', 'Diego', 'Aline', 'Thiago', 'Vanessa', 'Marcelo', 'Renata', 'Felipe', 'Adriana', 'Rodrigo', 'Simone', 'André', 'Cristina', 'Eduardo', 'Tatiane', 'Vinícius'];
const lastNames = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Lima', 'Araújo', 'Fernandes', 'Carvalho', 'Gomes', 'Martins', 'Rocha', 'Ribeiro', 'Alves', 'Monteiro', 'Barbosa'];
const cities = [
  { city: 'São Paulo', state: 'SP' },
  { city: 'Campinas', state: 'SP' },
  { city: 'Rio de Janeiro', state: 'RJ' },
  { city: 'Belo Horizonte', state: 'MG' },
  { city: 'Curitiba', state: 'PR' },
  { city: 'Porto Alegre', state: 'RS' },
  { city: 'Salvador', state: 'BA' },
  { city: 'Recife', state: 'PE' },
  { city: 'Fortaleza', state: 'CE' },
  { city: 'Goiânia', state: 'GO' },
];
const companySuffixes = ['ME', 'LTDA', 'EPP', 'SA'];
const companyTypes = ['Mercado', 'Padaria', 'Restaurante', 'Lanchonete', 'Bar', 'Mercearia', 'Empório', 'Adega', 'Quitanda', 'Confeitaria'];

const categoryNames = ['Bebidas', 'Alimentos', 'Limpeza', 'Higiene', 'Hortifruti', 'Padaria', 'Frios e Laticínios', 'Carnes', 'Congelados', 'Doces e Sobremesas', 'Snacks', 'Cereais e Grãos', 'Temperos e Molhos', 'Pet Shop', 'Utilidades', 'Papelaria', 'Bazar', 'Bebês', 'Beleza', 'Eletro'];

const productBases: Record<string, string[]> = {
  'Bebidas': ['Refrigerante Cola 2L', 'Refrigerante Guaraná 2L', 'Suco de Laranja 1L', 'Suco de Uva 1L', 'Água Mineral 500ml', 'Água com Gás 500ml', 'Cerveja Lata 350ml', 'Cerveja Long Neck', 'Energético 250ml', 'Chá Gelado 1L', 'Água de Coco 1L', 'Vinho Tinto 750ml'],
  'Alimentos': ['Arroz 5kg', 'Feijão Carioca 1kg', 'Macarrão Espaguete 500g', 'Óleo de Soja 900ml', 'Café 500g', 'Açúcar 1kg', 'Sal 1kg', 'Farinha de Trigo 1kg', 'Molho de Tomate 340g', 'Atum em Lata', 'Sardinha em Lata', 'Azeite 500ml'],
  'Limpeza': ['Detergente 500ml', 'Sabão em Pó 1kg', 'Amaciante 2L', 'Água Sanitária 1L', 'Desinfetante 500ml', 'Limpa Vidros 500ml', 'Esponja de Aço', 'Esponja Multiuso', 'Saco de Lixo 50L', 'Pano de Chão'],
  'Higiene': ['Sabonete 90g', 'Papel Higiênico 4 rolos', 'Creme Dental 90g', 'Shampoo 350ml', 'Condicionador 350ml', 'Desodorante Aerosol', 'Escova de Dentes', 'Fio Dental 50m', 'Absorvente 8un', 'Cotonetes 75un'],
  'Hortifruti': ['Banana Prata kg', 'Maçã Gala kg', 'Laranja Pera kg', 'Tomate kg', 'Cebola kg', 'Batata kg', 'Alface Unidade', 'Cenoura kg', 'Limão kg', 'Mamão Formosa kg'],
  'Padaria': ['Pão Francês kg', 'Pão de Forma 500g', 'Pão Integral 500g', 'Bolo de Chocolate', 'Bolo de Fubá', 'Sonho Unidade', 'Croissant', 'Torrada Pacote', 'Rosquinha 400g', 'Biscoito de Polvilho'],
  'Frios e Laticínios': ['Leite Integral 1L', 'Leite Desnatado 1L', 'Queijo Mussarela kg', 'Queijo Prato kg', 'Presunto kg', 'Mortadela kg', 'Iogurte Natural 170g', 'Manteiga 200g', 'Margarina 500g', 'Requeijão 200g'],
  'Carnes': ['Frango Inteiro kg', 'Peito de Frango kg', 'Carne Moída kg', 'Alcatra kg', 'Costela Bovina kg', 'Linguiça Toscana kg', 'Bacon kg', 'Picanha kg', 'Coxa de Frango kg', 'Filé de Tilápia kg'],
  'Congelados': ['Pizza Congelada', 'Lasanha Congelada 600g', 'Hambúrguer Caixa 12un', 'Batata Pré-Frita 1kg', 'Sorvete 2L', 'Açaí 1L', 'Pão de Queijo 1kg', 'Nuggets 300g', 'Legumes Congelados 1kg', 'Polpa de Fruta 100g'],
  'Doces e Sobremesas': ['Chocolate Barra 90g', 'Bombom Caixa', 'Bala de Goma 500g', 'Pirulito Unidade', 'Doce de Leite 400g', 'Goiabada 300g', 'Gelatina 25g', 'Pudim em Pó', 'Leite Condensado 395g', 'Creme de Leite 200g'],
  'Snacks': ['Batata Chips 100g', 'Salgadinho de Milho 80g', 'Amendoim 150g', 'Castanha de Caju 100g', 'Pipoca de Micro-ondas', 'Biscoito Recheado 130g', 'Biscoito Água e Sal 200g', 'Torradinha 100g', 'Mix de Frutas Secas', 'Barra de Cereal'],
  'Cereais e Grãos': ['Aveia em Flocos 200g', 'Granola 500g', 'Cereal Matinal 300g', 'Quinoa 250g', 'Chia 150g', 'Linhaça 200g', 'Lentilha 500g', 'Grão de Bico 500g', 'Ervilha Seca 500g', 'Milho de Pipoca 500g'],
  'Temperos e Molhos': ['Ketchup 380g', 'Maionese 500g', 'Mostarda 200g', 'Pimenta do Reino 30g', 'Orégano 10g', 'Caldo de Galinha 6un', 'Tempero Completo 300g', 'Molho Shoyu 150ml', 'Vinagre 750ml', 'Molho de Pimenta 150ml'],
  'Pet Shop': ['Ração Cães Adultos 1kg', 'Ração Gatos 1kg', 'Petisco para Cães', 'Areia Sanitária 4kg', 'Brinquedo Mordedor', 'Shampoo Pet 500ml', 'Coleira Média', 'Comedouro Plástico', 'Tapete Higiênico 7un', 'Osso Natural'],
  'Utilidades': ['Pilha AA 4un', 'Pilha AAA 4un', 'Lâmpada LED 9W', 'Fita Adesiva 45m', 'Cola Branca 90g', 'Fósforo 10 caixas', 'Vela Branca 8un', 'Isqueiro', 'Extensão 3m', 'Adaptador de Tomada'],
  'Papelaria': ['Caderno 96 folhas', 'Caneta Azul', 'Lápis Preto', 'Borracha Branca', 'Papel Sulfite 100fl', 'Tesoura Escolar', 'Régua 30cm', 'Marcador de Texto', 'Envelope A4 10un', 'Bloco de Notas'],
  'Bazar': ['Copo Vidro 300ml', 'Prato Raso Unidade', 'Talher Inox Jogo', 'Panela Alumínio 20cm', 'Tábua de Corte', 'Pote Plástico 1L', 'Garrafa Térmica 1L', 'Abridor de Latas', 'Escorredor de Louça', 'Lixeira 15L'],
  'Bebês': ['Fralda P 30un', 'Fralda M 30un', 'Fralda G 30un', 'Lenço Umedecido 100un', 'Pomada para Assadura', 'Shampoo Infantil 200ml', 'Sabonete Infantil', 'Mamadeira 250ml', 'Chupeta', 'Talco Infantil 100g'],
  'Beleza': ['Esmalte Vermelho', 'Acetona 100ml', 'Algodão 50g', 'Creme Hidratante 200ml', 'Protetor Solar FPS50', 'Máscara Capilar 300g', 'Tintura de Cabelo', 'Gel Fixador 250g', 'Lixa de Unha', 'Batom Matte'],
  'Eletro': ['Fone de Ouvido P2', 'Carregador USB-C', 'Cabo USB 1m', 'Mouse USB', 'Pen Drive 32GB', 'Suporte de Celular', 'Caixa de Som Bluetooth', 'Relógio de Parede', 'Calculadora', 'Lanterna LED'],
};

async function main() {
  console.log('🌱 Gerando massa de dados (isso pode levar ~1 minuto)...');

  // ---------- limpa tudo (ordem respeitando FKs) ----------
  await prisma.cashMovement.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.cashSession.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.customer.deleteMany();

  // ---------- 20 categorias ----------
  await prisma.category.createMany({ data: categoryNames.map((name) => ({ name })) });
  const categories = await prisma.category.findMany();
  console.log(`✔ ${categories.length} categorias`);

  // ---------- 200 fornecedores ----------
  const supplierData = Array.from({ length: 200 }, (_, i) => {
    const type = pick(companyTypes);
    const name = `${type} ${pick(lastNames)} ${pick(companySuffixes)} ${String(i + 1).padStart(3, '0')}`;
    return {
      name: `Distribuidora ${name}`,
      document: String(10000000000000 + i * 137 + rand(0, 99)).slice(0, 14),
      phone: `(${rand(11, 99)}) ${rand(3000, 5999)}-${rand(1000, 9999)}`,
      email: `contato${i + 1}@fornecedor${i + 1}.com.br`,
    };
  });
  await prisma.supplier.createMany({ data: supplierData });
  const suppliers = await prisma.supplier.findMany({ select: { id: true } });
  console.log(`✔ ${suppliers.length} fornecedores`);

  // ---------- 200 clientes (170 PF, 30 PJ) ----------
  const customerData = Array.from({ length: 200 }, (_, i) => {
    const loc = pick(cities);
    const isPJ = i >= 170;
    const name = isPJ
      ? `${pick(companyTypes)} ${pick(lastNames)} ${pick(companySuffixes)}`
      : `${pick(firstNames)} ${pick(lastNames)} ${pick(lastNames)}`;
    return {
      name,
      personType: isPJ ? ('JURIDICA' as const) : ('FISICA' as const),
      document: isPJ
        ? String(20000000000000 + i * 311 + rand(0, 99)).slice(0, 14)
        : String(10000000000 + i * 271 + rand(0, 99)).slice(0, 11),
      phone: `(${rand(11, 99)}) 9${rand(6000, 9999)}-${rand(1000, 9999)}`,
      email: rand(0, 10) > 2 ? `cliente${i + 1}@email.com` : null,
      street: `Rua ${pick(lastNames)}`,
      number: String(rand(1, 2000)),
      district: `Bairro ${pick(['Centro', 'Jardim América', 'Vila Nova', 'Santa Rita', 'Boa Vista', 'São José'])}`,
      city: loc.city,
      state: loc.state,
      zipCode: `${rand(10000, 99999)}-${rand(100, 999)}`,
    };
  });
  await prisma.customer.createMany({ data: customerData });
  const customers = await prisma.customer.findMany({ select: { id: true } });
  console.log(`✔ ${customers.length} clientes`);

  // ---------- 200 produtos ----------
  const productData: {
    name: string;
    sku: string;
    barcode: string;
    categoryId: number;
    costPrice: number;
    salePrice: number;
    quantity: number;
    minStock: number;
  }[] = [];
  let skuCounter = 1;
  outer: while (productData.length < 200) {
    for (const category of categories) {
      if (productData.length >= 200) break outer;
      const bases = productBases[category.name] ?? ['Produto Genérico'];
      const base = pick(bases);
      const variant = pick(['', '', '', ' Premium', ' Tradicional', ' Light', ' Especial', ' Extra']);
      const name = `${base}${variant} #${skuCounter}`;
      const cost = money(rand(100, 5000) / 100);
      productData.push({
        name,
        sku: `PRD-${String(skuCounter).padStart(4, '0')}`,
        barcode: String(7890000000000 + skuCounter * 7),
        categoryId: category.id,
        costPrice: cost,
        salePrice: money(cost * (1 + rand(25, 80) / 100)),
        quantity: rand(20, 300),
        minStock: rand(5, 30),
      });
      skuCounter++;
    }
  }
  await prisma.product.createMany({ data: productData });
  const products = await prisma.product.findMany();
  console.log(`✔ ${products.length} produtos`);

  // ---------- entradas iniciais de estoque (1 por produto, com fornecedor) ----------
  await prisma.stockMovement.createMany({
    data: products.map((p) => ({
      productId: p.id,
      type: 'ENTRADA' as const,
      quantity: p.quantity,
      unitCost: p.costPrice,
      supplierId: pick(suppliers).id,
      reason: 'Saldo inicial (seed)',
      createdAt: new Date(Date.now() - 65 * 24 * 60 * 60 * 1000),
    })),
  });
  console.log(`✔ ${products.length} movimentações de entrada`);

  // ---------- 24 sessões de caixa fechadas + 200 vendas nos últimos 60 dias ----------
  const paymentMethods: PaymentMethod[] = ['DINHEIRO', 'DINHEIRO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'PIX', 'PIX'];
  const stockLeft = new Map(products.map((p) => [p.id, p.quantity]));
  let salesCreated = 0;
  const SESSIONS = 24;
  const TOTAL_SALES = 200;

  for (let s = 0; s < SESSIONS; s++) {
    const daysAgo = 60 - Math.floor((s * 60) / SESSIONS);
    const openedAt = new Date();
    openedAt.setDate(openedAt.getDate() - daysAgo);
    openedAt.setHours(8, rand(0, 59), 0, 0);
    const closedAt = new Date(openedAt);
    closedAt.setHours(18, rand(0, 59), 0, 0);

    const openingAmount = money(rand(50, 200));
    const session = await prisma.cashSession.create({
      data: { status: 'FECHADO', openingAmount, openedAt, closedAt },
    });
    await prisma.cashMovement.create({
      data: { cashSessionId: session.id, type: 'ABERTURA', amount: openingAmount, description: 'Abertura de caixa', createdAt: openedAt },
    });

    let cashTotal = openingAmount;
    const salesThisSession = s === SESSIONS - 1 ? TOTAL_SALES - salesCreated : Math.min(rand(6, 11), TOTAL_SALES - salesCreated);

    for (let v = 0; v < salesThisSession; v++) {
      const soldAt = new Date(openedAt.getTime() + rand(1, 9 * 60) * 60 * 1000);
      const paymentMethod = pick(paymentMethods);
      const customerId = rand(0, 10) > 3 ? pick(customers).id : null; // ~60% com cliente
      const cancelled = rand(1, 100) <= 5; // ~5% canceladas

      // 1 a 4 itens com estoque disponível
      const itemCount = rand(1, 4);
      const chosen = new Map<number, { product: (typeof products)[0]; qty: number }>();
      for (let k = 0; k < itemCount; k++) {
        const product = pick(products);
        const left = stockLeft.get(product.id)!;
        if (left < 3 || chosen.has(product.id)) continue;
        chosen.set(product.id, { product, qty: rand(1, 3) });
      }
      if (chosen.size === 0) continue;

      let subtotal = 0;
      const items = [...chosen.values()].map(({ product, qty }) => {
        const unitPrice = Number(product.salePrice);
        subtotal += unitPrice * qty;
        return { productId: product.id, quantity: qty, unitPrice, total: money(unitPrice * qty) };
      });
      subtotal = money(subtotal);
      const discount = rand(1, 100) <= 15 ? money(Math.min(rand(2, 10), subtotal * 0.2)) : 0;
      const total = money(subtotal - discount);

      const sale = await prisma.sale.create({
        data: {
          customerId,
          cashSessionId: session.id,
          status: cancelled ? 'CANCELADA' : 'CONCLUIDA',
          paymentMethod,
          subtotal,
          discount,
          total,
          createdAt: soldAt,
          items: { create: items },
        },
      });
      salesCreated++;

      // baixa de estoque + movimento (e estorno se cancelada)
      for (const item of items) {
        await prisma.stockMovement.create({
          data: { productId: item.productId, type: 'SAIDA', quantity: item.quantity, saleId: sale.id, reason: `Venda #${sale.id}`, createdAt: soldAt },
        });
        if (cancelled) {
          await prisma.stockMovement.create({
            data: { productId: item.productId, type: 'ENTRADA', quantity: item.quantity, saleId: sale.id, reason: `Estorno da venda #${sale.id}`, createdAt: soldAt },
          });
        } else {
          stockLeft.set(item.productId, stockLeft.get(item.productId)! - item.quantity);
        }
      }

      if (paymentMethod === 'DINHEIRO') {
        await prisma.cashMovement.create({
          data: { cashSessionId: session.id, type: 'VENDA', amount: total, saleId: sale.id, description: `Venda #${sale.id}`, createdAt: soldAt },
        });
        cashTotal = money(cashTotal + total);
        if (cancelled) {
          await prisma.cashMovement.create({
            data: { cashSessionId: session.id, type: 'ESTORNO', amount: total, saleId: sale.id, description: `Estorno da venda #${sale.id}`, createdAt: soldAt },
          });
          cashTotal = money(cashTotal - total);
        }
      }
    }

    // sangria ocasional
    if (cashTotal > 300 && rand(1, 100) <= 40) {
      const sangria = money(Math.floor(cashTotal / 2));
      await prisma.cashMovement.create({
        data: { cashSessionId: session.id, type: 'SANGRIA', amount: sangria, description: 'Depósito bancário', createdAt: new Date(closedAt.getTime() - 60 * 60 * 1000) },
      });
      cashTotal = money(cashTotal - sangria);
    }

    // fechamento (85% sem diferença, 15% com pequena falta/sobra)
    const diff = rand(1, 100) <= 85 ? 0 : money(pick([-1, 1]) * rand(50, 1500) / 100);
    const closingAmount = money(cashTotal + diff);
    await prisma.cashMovement.create({
      data: { cashSessionId: session.id, type: 'FECHAMENTO', amount: closingAmount, description: 'Fechamento de caixa', createdAt: closedAt },
    });
    await prisma.cashSession.update({
      where: { id: session.id },
      data: { closingAmount, expectedAmount: cashTotal, difference: diff },
    });
  }
  console.log(`✔ ${SESSIONS} sessões de caixa, ${salesCreated} vendas`);

  // ---------- sincroniza o saldo final de cada produto ----------
  for (const [productId, quantity] of stockLeft) {
    await prisma.product.update({ where: { id: productId }, data: { quantity } });
  }

  console.log('✅ Seed concluído: 20 categorias, 200 fornecedores, 200 clientes, 200 produtos, 200 vendas em 24 sessões de caixa.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
