const Facture = require('../models/Facture');
const Transaction = require('../models/Transaction');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Helper function to convert number to French text (same as Devis)
const convertNumberToFrench = (number) => {
  const ones = [
    '', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
    'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'
  ];
  
  const tens = [
    '', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'
  ];
  
  const convertUnits = (n) => {
    if (n < 20) return ones[n];
    if (n < 100) {
      const ten = Math.floor(n / 10);
      const unit = n % 10;
      
      if (ten === 7) return 'soixante-' + ones[10 + unit];
      if (ten === 9) return 'quatre-vingt-' + ones[10 + unit];
      if (ten === 8 && unit === 0) return 'quatre-vingts';
      
      return tens[ten] + (unit ? '-' + ones[unit] : '');
    }
    return '';
  };
  
  const convertHundreds = (n) => {
    if (n === 0) return '';
    
    const hundreds = Math.floor(n / 100);
    const remainder = n % 100;
    
    let result = '';
    if (hundreds === 1) {
      result = 'cent';
    } else if (hundreds > 1) {
      result = ones[hundreds] + ' cent';
    }
    
    if (hundreds > 1 && remainder === 0) result += 's';
    
    if (remainder > 0) {
      if (result) result += ' ';
      result += convertUnits(remainder);
    }
    
    return result;
  };
  
  if (number === 0) return 'zéro';
  
  // Split into integer and decimal parts
  const parts = number.toString().split('.');
  const integerPart = parseInt(parts[0]);
  const decimalPart = parts[1] ? parseInt(parts[1].padEnd(3, '0').substring(0, 3)) : 0;
  
  let result = '';
  
  // Convert integer part
  if (integerPart === 0) {
    result = 'zéro';
  } else if (integerPart < 1000) {
    result = convertHundreds(integerPart);
  } else if (integerPart < 1000000) {
    const thousands = Math.floor(integerPart / 1000);
    const remainder = integerPart % 1000;
    
    if (thousands === 1) {
      result = 'mille';
    } else {
      result = convertHundreds(thousands) + ' mille';
    }
    
    if (remainder > 0) {
      result += ' ' + convertHundreds(remainder);
    }
  } else {
    const millions = Math.floor(integerPart / 1000000);
    const remainder = integerPart % 1000000;
    
    if (millions === 1) {
      result = 'un million';
    } else {
      result = convertHundreds(millions) + ' millions';
    }
    
    if (remainder >= 1000) {
      const thousands = Math.floor(remainder / 1000);
      const finalRemainder = remainder % 1000;
      
      if (thousands === 1) {
        result += ' mille';
      } else {
        result += ' ' + convertHundreds(thousands) + ' mille';
      }
      
      if (finalRemainder > 0) {
        result += ' ' + convertHundreds(finalRemainder);
      }
    } else if (remainder > 0) {
      result += ' ' + convertHundreds(remainder);
    }
  }
  
  // Add "Dinars"
  result += ' Dinars';
  
  // Convert decimal part (millimes)
  if (decimalPart > 0) {
    result += ' ' + convertHundreds(decimalPart) + ' millimes';
  }
  
  return result.charAt(0).toUpperCase() + result.slice(1);
};

// Helper function for transaction ID generation
const generateTransactionId = () => {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `TXN-${timestamp}-${random}`;
};

// @desc    Get all factures
// @route   GET /api/factures
// @access  Private
const getAllFactures = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    let query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    const facturesList = await Facture.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Facture.countDocuments(query);

    res.json({
      factures: facturesList,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    console.error('Error fetching factures:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single facture
// @route   GET /api/factures/:id
// @access  Private
const getFacture = async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id)
      .populate('createdBy', 'name email');
    
    if (!facture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    res.json(facture);
  } catch (error) {
    console.error('Error fetching facture:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new facture
// @route   POST /api/factures
// @access  Private
const createFacture = async (req, res) => {
  try {
    // Validate required fields
    const { factureId, clientInfo, dueDate, items } = req.body;
    
    // Validate factureId
    if (!factureId || !factureId.trim()) {
      return res.status(400).json({ 
        message: 'Facture number is required' 
      });
    }

    // Check if facture number already exists
    const existingFacture = await Facture.findOne({ factureId: factureId.trim() });
    if (existingFacture) {
      return res.status(400).json({ 
        message: 'Facture number already exists. Please choose a different number.' 
      });
    }
    
    // Validate clientInfo (not client)
    if (!clientInfo || !clientInfo.name || !clientInfo.address || !clientInfo.phone) {
      return res.status(400).json({ 
        message: 'Client information is required (name, address, phone)' 
      });
    }
    
    if (!dueDate) {
      return res.status(400).json({ 
        message: 'Due date is required' 
      });
    }
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        message: 'At least one item is required' 
      });
    }
    
    // Validate each item
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.designation || !item.designation.trim()) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Designation is required` 
        });
      }
      if (!item.quantity || item.quantity <= 0) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Valid quantity is required` 
        });
      }
      if (item.unitPriceHT === undefined || item.unitPriceHT < 0) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Valid unit price is required` 
        });
      }
      if (item.tvaRate === undefined || item.tvaRate < 0 || item.tvaRate > 100) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Valid TVA rate (0-100%) is required` 
        });
      }
    }

    const factureData = {
      ...req.body,
      factureId: factureId.trim(),
      createdBy: req.user._id
    };

    const facture = await Facture.create(factureData);

    // Calculate total amount for transaction
    const totalAmount = facture.totals.totalTTC;

    // CREATE TRANSACTION - REMOVE the 'client' field if it exists
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'income',
      category: 'Sales',
      description: `Facture ${facture.factureId} - ${facture.clientInfo.name}`,
      amount: totalAmount,
      currency: 'TND',
      date: new Date(),
      paymentMethod: facture.paymentMethod || 'bank-transfer',
      status: 'pending',
      createdBy: req.user._id,
      notes: `Invoice created for client ${facture.clientInfo.name}. Due date: ${new Date(facture.dueDate).toLocaleDateString()}`
      // REMOVE this line if it exists: client: facture.clientInfo._id,
    };

    // Only create transaction if Transaction model exists
    let transaction = null;
    try {
      transaction = await Transaction.create(transactionData);
    } catch (transactionError) {
      console.warn('Transaction creation failed, continuing without transaction:', transactionError.message);
    }

    const populatedFacture = await Facture.findById(facture._id)
      .populate('createdBy', 'name email');

    res.status(201).json({
      ...populatedFacture.toObject(),
      transaction: transaction,
      message: 'Facture created successfully'
    });
  } catch (error) {
    console.error('Error creating facture:', error);
    console.error('Full error object:', error); // Add this for debugging
    
    // Handle validation errors more gracefully
    if (error.name === 'ValidationError') {
      const errorMessages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed: ' + errorMessages.join(', ') 
      });
    }

    // Handle duplicate key error
    if (error.code === 11000 && error.keyPattern?.factureId) {
      return res.status(400).json({ 
        message: 'Facture number already exists. Please choose a different number.' 
      });
    }
    
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update facture
// @route   PUT /api/factures/:id
// @access  Private
const updateFacture = async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    // If factureId is being updated, check for duplicates
    if (req.body.factureId && req.body.factureId.trim() !== facture.factureId) {
      const existingFacture = await Facture.findOne({ 
        factureId: req.body.factureId.trim(),
        _id: { $ne: req.params.id } // Exclude current facture
      });
      
      if (existingFacture) {
        return res.status(400).json({ 
          message: 'Facture number already exists. Please choose a different number.' 
        });
      }
    }

    const updatedFacture = await Facture.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    res.json({
      ...updatedFacture.toObject(),
      message: 'Facture updated successfully'
    });
  } catch (error) {
    console.error('Error updating facture:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errorMessages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed: ' + errorMessages.join(', ') 
      });
    }

    // Handle duplicate key error
    if (error.code === 11000 && error.keyPattern?.factureId) {
      return res.status(400).json({ 
        message: 'Facture number already exists. Please choose a different number.' 
      });
    }
    
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete facture
// @route   DELETE /api/factures/:id
// @access  Private
const deleteFacture = async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    await Facture.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Facture deleted successfully' });
  } catch (error) {
    console.error('Error deleting facture:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update facture status
// @route   PATCH /api/factures/:id/status
// @access  Private
const updateFactureStatus = async (req, res) => {
  try {
    const { status } = req.query;
    
    if (!['pending', 'paid', 'overdue', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const facture = await Facture.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!facture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    // If marked as paid, update related transaction
    if (status === 'paid') {
      await Transaction.findOneAndUpdate(
        { 
          description: { $regex: `Facture ${facture.factureId}` },
          type: 'income'
        },
        { status: 'completed' }
      );
    }

    res.json({
      ...facture.toObject(),
      message: `Facture status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating facture status:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Export facture to Excel
// @route   GET /api/factures/:id/export
// @access  Private
const exportFactureToExcel = async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id)
      .populate('createdBy', 'name email');
    
    if (!facture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    // Create a new workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Facture');

    // Set column widths
    worksheet.columns = [
      { width: 6 },   // A - N°
      { width: 30 },  // B - Désignation  
      { width: 10 },  // C - Qté
      { width: 12 },  // D - P.U.H.T
      { width: 12 },  // E - Taux TVA
      { width: 14 },  // F - Mont. H.T
      { width: 14 },  // G - Mont. TVA
      { width: 14 }   // H - Mont. T.T.C
    ];

    // Add BAM Logo
    const logoPath = path.join(__dirname, '../../client/public/images/bam-logo.png');
    
    if (fs.existsSync(logoPath)) {
      try {
        const logoImageId = workbook.addImage({
          filename: logoPath,
          extension: 'png',
        });
        
        worksheet.addImage(logoImageId, {
          tl: { col: 0, row: 0 },
          ext: { width: 80, height: 60 }
        });
        
        console.log('Logo added successfully');
      } catch (logoError) {
        console.warn('Could not add logo:', logoError.message);
      }
    }

    // Company Header
    worksheet.mergeCells('B1:H3');
    worksheet.getCell('B1').value = 'BAM - Société de Menuiserie\nTél: 98920969/56100055 | Email: ste.menuiserie.bam@gmail.com | Tunis, Tunisia';
    worksheet.getCell('B1').font = { size: 12, bold: true, color: { argb: 'FF1F4E79' } };
    worksheet.getCell('B1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    worksheet.getCell('B1').fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF0F8FF' }
    };

    // Add row heights
    worksheet.getRow(1).height = 25;
    worksheet.getRow(2).height = 25;
    worksheet.getRow(3).height = 25;

    // Document title
    worksheet.mergeCells('A5:H5');
    worksheet.getCell('A5').value = 'FACTURE';
    worksheet.getCell('A5').font = { size: 20, bold: true, color: { argb: 'FF1F4E79' } };
    worksheet.getCell('A5').alignment = { horizontal: 'center' };

    // Get facture number
    const factureNumber = facture.factureId;
    
    // RECTANGLE 1: Facture info (A7:B8) - COMPACT
    worksheet.getCell('A7').value = `Facture N° ${factureNumber}`;
    worksheet.getCell('A7').font = { bold: true };
    worksheet.getCell('A8').value = `Échéance ${new Date(facture.dueDate).toLocaleDateString('fr-FR')}`;
    worksheet.getCell('A8').font = { bold: true };

    // Add rectangle border around facture info (A7:B8)
    for (let row = 7; row <= 8; row++) {
      for (let col = 1; col <= 2; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: row === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 8 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 2 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEEF7FF' }
        };
      }
    }
    
    // RECTANGLE 2: Date, T.V.A and RIB info (F7:G9) - COMPACT
    worksheet.getCell('F7').value = `Date: ${facture.dateCreated.toLocaleDateString('fr-FR')}`;
    worksheet.getCell('F7').font = { bold: true };
    worksheet.getCell('F8').value = 'T.V.A: 1734057 FAM 000';
    worksheet.getCell('F8').font = { bold: true, size: 9 };
    worksheet.getCell('F9').value = 'RIB BIAT: 08046020011000322540';
    worksheet.getCell('F9').font = { bold: true, size: 9 };

    // Add rectangle border around company info (F7:G9)
    for (let row = 7; row <= 9; row++) {
      for (let col = 6; col <= 7; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: row === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 9 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 6 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F9FA' }
        };
      }
    }

    // RECTANGLE 3: Client Information (A11:B14) - MORE COMPACT
    worksheet.getCell('A11').value = 'Client:';
    worksheet.getCell('A11').font = { bold: true };
    worksheet.getCell('A12').value = facture.clientInfo.name;
    worksheet.getCell('A13').value = facture.clientInfo.address;
    worksheet.getCell('A14').value = `Tél: ${facture.clientInfo.phone}`;
    if (facture.clientInfo.email) {
      worksheet.getCell('B14').value = `Email: ${facture.clientInfo.email}`;
    }

    // Add rectangle border around client info (A11:B14) - MORE COMPACT
    for (let row = 11; row <= 14; row++) {
      for (let col = 1; col <= 2; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: row === 11 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 14 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 2 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEEF7FF' }
        };
      }
    }

    // Table headers (row 16)
    const headerRow = 16;
    const headers = ['N°', 'Désignation', 'Qté', 'P.U.H.T', 'Taux TVA', 'Mont. H.T', 'Mont. TVA', 'Mont. T.T.C'];
    
    headers.forEach((header, index) => {
      const cell = worksheet.getCell(headerRow, index + 1);
      cell.value = header;
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4F81BD' }
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
      };
    });

    // Add items (starting from row 17)
    const itemsStartRow = 17;
    facture.items.forEach((item, index) => {
      const row = itemsStartRow + index;
      
      worksheet.getCell(row, 1).value = index + 1;
      worksheet.getCell(row, 2).value = item.designation;
      worksheet.getCell(row, 3).value = item.quantity;
      worksheet.getCell(row, 4).value = item.unitPriceHT;
      worksheet.getCell(row, 5).value = item.tvaRate / 100;
      worksheet.getCell(row, 6).value = item.totalHT;
      worksheet.getCell(row, 7).value = item.totalTVA;
      worksheet.getCell(row, 8).value = item.totalTTC;

      // Format and borders for each cell
      for (let col = 1; col <= 8; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF000000' } },
          left: { style: 'thin', color: { argb: 'FF000000' } },
          bottom: { style: 'thin', color: { argb: 'FF000000' } },
          right: { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        if (col === 1) cell.alignment = { horizontal: 'center' };
        if (col === 2) cell.alignment = { horizontal: 'left' };
        if (col >= 3) cell.alignment = { horizontal: 'right' };
        
        if (col === 3) cell.numFmt = '0.00';
        if (col === 4 || col >= 6) cell.numFmt = '#,##0.000';
        if (col === 5) cell.numFmt = '0.00%';
      }
    });

    // RECTANGLE 4: Totals section (G:H only) - NO EMPTY COLUMNS
    const totalsStartRow = itemsStartRow + facture.items.length + 2;
    const totalsData = [
      ['Total H.T:', facture.totals.subtotalHT],
      ['FODEC (1%):', facture.totals.fodec],
      ['Net à payer H.T:', facture.totals.totalHT],
      ['Droit de timbre:', facture.totals.droitTimbre],
      ['Total TVA:', facture.totals.totalTVA],
      ['TOTAL T.T.C:', facture.totals.totalTTC]
    ];

    // Add totals with rectangle border (G:H only)
    totalsData.forEach(([label, value], index) => {
      const row = totalsStartRow + index;
      
      worksheet.getCell(row, 7).value = label;
      worksheet.getCell(row, 8).value = value;
      
      worksheet.getCell(row, 7).font = { bold: true };
      worksheet.getCell(row, 8).font = { bold: true };
      worksheet.getCell(row, 8).numFmt = '#,##0.000';
      worksheet.getCell(row, 7).alignment = { horizontal: 'right' };
      worksheet.getCell(row, 8).alignment = { horizontal: 'right' };
      
      if (index === totalsData.length - 1) {
        worksheet.getCell(row, 7).font = { bold: true, size: 12, color: { argb: 'FF1F4E79' } };
        worksheet.getCell(row, 8).font = { bold: true, size: 12, color: { argb: 'FF1F4E79' } };
        worksheet.getCell(row, 8).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFE4B5' }
        };
      }

      for (let col = 7; col <= 8; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: index === 0 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: index === totalsData.length - 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 8 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        if (index !== totalsData.length - 1) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF0F8FF' }
          };
        }
      }
    });

    // ADD: French amount text
    const frenchAmountRow = totalsStartRow + totalsData.length + 2;
    const totalTTC = facture.totals.totalTTC || 0;
    const frenchAmount = convertNumberToFrench(totalTTC);
    
    worksheet.mergeCells(`A${frenchAmountRow}:H${frenchAmountRow + 1}`);
    worksheet.getCell(`A${frenchAmountRow}`).value = `Arrêté la présente facture à la somme de : ${frenchAmount}`;
    worksheet.getCell(`A${frenchAmountRow}`).font = { bold: true, size: 11, color: { argb: 'FF1F4E79' } };
    worksheet.getCell(`A${frenchAmountRow}`).alignment = { 
      horizontal: 'center', 
      vertical: 'middle', 
      wrapText: true 
    };
    worksheet.getCell(`A${frenchAmountRow}`).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFEF7E0' }
    };
    
    // Add border around the French amount text
    for (let col = 1; col <= 8; col++) {
      const cell1 = worksheet.getCell(frenchAmountRow, col);
      const cell2 = worksheet.getCell(frenchAmountRow + 1, col);
      
      [cell1, cell2].forEach(cell => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1F4E79' } },
          bottom: { style: 'medium', color: { argb: 'FF1F4E79' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF1F4E79' } } : { style: 'thin', color: { argb: 'FF1F4E79' } },
          right: col === 8 ? { style: 'medium', color: { argb: 'FF1F4E79' } } : { style: 'thin', color: { argb: 'FF1F4E79' } }
        };
      });
    }

    // Payment terms section
    const paymentRow = frenchAmountRow + 4;
    worksheet.getCell(`A${paymentRow}`).value = `Conditions de paiement: ${facture.paymentTerms || 'Net 30 days'}`;
    worksheet.getCell(`A${paymentRow}`).font = { bold: true };
    
    // Signature section (moved down)
    const signatureRow = paymentRow + 2;
    worksheet.getCell(`A${signatureRow}`).value = 'Signature et cachet:';
    worksheet.getCell(`A${signatureRow}`).font = { bold: true };

    worksheet.getCell(`F${signatureRow}`).value = 'Bon pour accord:';
    worksheet.getCell(`F${signatureRow}`).font = { bold: true };

    // Add notes if present
    if (facture.notes) {
      const notesRow = signatureRow + 3;
      worksheet.getCell(`A${notesRow}`).value = 'Observations:';
      worksheet.getCell(`A${notesRow}`).font = { bold: true };
      
      worksheet.mergeCells(`A${notesRow + 1}:H${notesRow + 2}`);
      worksheet.getCell(`A${notesRow + 1}`).value = facture.notes;
      worksheet.getCell(`A${notesRow + 1}`).alignment = { 
        horizontal: 'left', 
        vertical: 'top', 
        wrapText: true 
      };
    }

    // Set response headers for Excel download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Facture_${factureNumber}.xlsx`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Error exporting facture to Excel:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllFactures,
  getFacture,
  createFacture,
  updateFacture,
  deleteFacture,
  updateFactureStatus,
  exportFactureToExcel
};