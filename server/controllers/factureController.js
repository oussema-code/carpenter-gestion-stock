const Facture = require('../models/Facture');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Helper function to convert number to French text
const convertNumberToFrench = (number) => {
  if (number === 0) return 'zéro';
  
  const ones = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  
  const convertHundreds = (num) => {
    let result = '';
    const hundreds = Math.floor(num / 100);
    const remainder = num % 100;
    
    if (hundreds > 0) {
      if (hundreds === 1) {
        result += 'cent';
      } else {
        result += ones[hundreds] + ' cent';
      }
      if (hundreds > 1 && remainder === 0) {
        result += 's';
      }
    }
    
    if (remainder > 0) {
      if (result) result += ' ';
      
      if (remainder < 10) {
        result += ones[remainder];
      } else if (remainder < 20) {
        result += teens[remainder - 10];
      } else {
        const tensDigit = Math.floor(remainder / 10);
        const onesDigit = remainder % 10;
        
        if (tensDigit === 7) {
          result += 'soixante';
          if (onesDigit === 0) {
            result += '-dix';
          } else if (onesDigit === 1) {
            result += ' et onze';
          } else {
            result += '-' + teens[onesDigit - 1];
          }
        } else if (tensDigit === 9) {
          result += 'quatre-vingt';
          if (onesDigit === 0) {
            result += '-dix';
          } else if (onesDigit === 1) {
            result += '-onze';
          } else {
            result += '-' + teens[onesDigit - 1];
          }
        } else {
          result += tens[tensDigit];
          if (tensDigit === 8 && onesDigit === 0) {
            result += 's';
          }
          if (onesDigit > 0) {
            if (onesDigit === 1 && (tensDigit === 2 || tensDigit === 3 || tensDigit === 4 || tensDigit === 5 || tensDigit === 6)) {
              result += ' et un';
            } else {
              result += '-' + ones[onesDigit];
            }
          }
        }
      }
    }
    
    return result;
  };
  
  const convertThousands = (num) => {
    if (num === 0) return '';
    if (num === 1) return 'mille';
    return convertHundreds(num) + ' mille';
  };
  
  const convertMillions = (num) => {
    if (num === 0) return '';
    if (num === 1) return 'un million';
    return convertHundreds(num) + ' millions';
  };
  
  let result = '';
  const integerPart = Math.floor(Math.abs(number));
  const decimalPart = Math.round((Math.abs(number) - integerPart) * 1000);
  
  if (integerPart >= 1000000) {
    const millions = Math.floor(integerPart / 1000000);
    result += convertMillions(millions);
    const remainder = integerPart % 1000000;
    if (remainder > 0) {
      result += ' ';
      if (remainder >= 1000) {
        const thousands = Math.floor(remainder / 1000);
        result += convertThousands(thousands);
        const finalRemainder = remainder % 1000;
        if (finalRemainder > 0) {
          result += ' ' + convertHundreds(finalRemainder);
        }
      } else {
        result += convertHundreds(remainder);
      }
    }
  } else if (integerPart >= 1000) {
    const thousands = Math.floor(integerPart / 1000);
    result += convertThousands(thousands);
    const remainder = integerPart % 1000;
    if (remainder > 0) {
      result += ' ' + convertHundreds(remainder);
    }
  } else {
    result = convertHundreds(integerPart);
  }
  
  // Add currency
  if (integerPart === 1) {
    result += ' dinar';
  } else {
    result += ' dinars';
  }
  
  // Add decimal part (millimes)
  if (decimalPart > 0) {
    result += ' ';
    result += convertHundreds(decimalPart);
    if (decimalPart === 1) {
      result += ' millime';
    } else {
      result += ' millimes';
    }
  }
  
  return result.charAt(0).toUpperCase() + result.slice(1);
};

// Helper function for transaction ID generation
const generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${randomStr}`.toUpperCase();
};

// @desc    Get all factures
// @route   GET /api/factures
// @access  Private
const getAllFactures = async (req, res) => {
  try {
    const { status, page = 1, limit = 10, search } = req.query;
    
    const options = { page: parseInt(page), limit: parseInt(limit) };
    if (status && status !== 'all') options.status = status;
    if (search) options.search = search;

    const facturesList = await Facture.findAll(options);
    const total = await Facture.count(options);

    // Get user info for each facture
    const facturesWithUsers = await Promise.all(
      facturesList.map(async (facture) => {
        const user = await User.findById(facture.createdBy);
        return {
          ...facture,
          createdBy: user ? { id: user.id, name: user.name, email: user.email } : null
        };
      })
    );

    res.json({
      factures: facturesWithUsers,
      currentPage: parseInt(page),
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
    const facture = await Facture.findById(req.params.id);
    
    if (!facture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    // Get user info
    const user = await User.findById(facture.createdBy);
    facture.createdBy = user ? { id: user.id, name: user.name, email: user.email } : null;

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
    const { factureId, client_name, client_address, dueDate, items } = req.body;
    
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
    
    // Validate client info
    if (!client_name || !client_address) {
      return res.status(400).json({ 
        message: 'Client information is required (name and address)' 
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
    }

    const factureData = {
      ...req.body,
      factureId: factureId.trim(),
      createdBy: req.user.id
    };

    const facture = await Facture.create(factureData);

    // Calculate total amount for transaction
    const totalAmount = facture.totalTTC || 0;

    // Create transaction
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'income',
      category: 'Sales',
      description: `Facture ${facture.factureId} - ${facture.client_name}`,
      amount: totalAmount,
      currency: 'TND',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'virement-bancaire',
      status: 'pending',
      createdBy: req.user.id,
      notes: `Invoice created for client ${facture.client_name}. Due date: ${new Date(facture.dueDate).toLocaleDateString()}`
    };

    let transaction = null;
    try {
      transaction = await Transaction.create(transactionData);
    } catch (transactionError) {
      console.warn('Transaction creation failed, continuing without transaction:', transactionError.message);
    }

    // Get user info for response
    const user = await User.findById(facture.createdBy);
    facture.createdBy = user ? { id: user.id, name: user.name, email: user.email } : null;

    res.status(201).json({
      ...facture,
      transaction: transaction,
      message: 'Facture created successfully'
    });
  } catch (error) {
    console.error('Error creating facture:', error);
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
      const existingFacture = await Facture.findOne({ factureId: req.body.factureId.trim() });
      
      if (existingFacture && existingFacture.id !== parseInt(req.params.id)) {
        return res.status(400).json({ 
          message: 'Facture number already exists. Please choose a different number.' 
        });
      }
    }

    const updatedFacture = await Facture.update(req.params.id, req.body);
    
    // Get user info
    const user = await User.findById(updatedFacture.createdBy);
    updatedFacture.createdBy = user ? { id: user.id, name: user.name, email: user.email } : null;

    res.json({
      ...updatedFacture,
      message: 'Facture updated successfully'
    });
  } catch (error) {
    console.error('Error updating facture:', error);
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

    await Facture.delete(req.params.id);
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
    
    if (!['draft', 'sent', 'paid', 'overdue', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updatedFacture = await Facture.update(req.params.id, { status });

    if (!updatedFacture) {
      return res.status(404).json({ message: 'Facture not found' });
    }

    // If marked as paid, update related transaction
    if (status === 'paid') {
      const { getDB } = require('../config/database');
      const db = getDB();
      
      const updateTransactionStmt = db.prepare(`
        UPDATE transactions 
        SET status = 'completed' 
        WHERE description LIKE ? AND type = 'income'
      `);
      updateTransactionStmt.run(`%Facture ${updatedFacture.factureId}%`);
    }

    res.json({
      ...updatedFacture,
      message: `Facture status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating facture status:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Export facture to Excel (keep existing implementation)
const exportFactureToExcel = async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id);
    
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

    // Add BAM Logo - Use correct path for portable version  
    const logoPath = process.env.NODE_ENV === 'production' 
      ? path.join(__dirname, '../../client/dist/images/bam-logo.png')  // Portable version
      : path.join(__dirname, '../../client/public/images/bam-logo.png'); // Development
    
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
        
        console.log('Facture logo added successfully');
      } catch (logoError) {
        console.warn('Could not add facture logo:', logoError.message);
        // Try alternative paths
        const altPaths = [
          path.join(__dirname, '../../client/public/images/bam-logo.png'),
          path.join(__dirname, '../../../client/public/images/bam-logo.png'),
          path.join(process.cwd(), 'client/public/images/bam-logo.png')
        ];
        
        for (const altPath of altPaths) {
          if (fs.existsSync(altPath)) {
            try {
              const altLogoImageId = workbook.addImage({
                filename: altPath,
                extension: 'png',
              });
              
              worksheet.addImage(altLogoImageId, {
                tl: { col: 0, row: 0 },
                ext: { width: 80, height: 60 }
              });
              
              console.log('Facture logo added from alternative path:', altPath);
              break;
            } catch (altError) {
              console.warn('Alternative logo path failed:', altPath, altError.message);
            }
          }
        }
      }
    } else {
      console.warn('Facture logo file not found at:', logoPath);
    }

    // Company Header
    worksheet.mergeCells('B1:H3');
    worksheet.getCell('B1').value = 'BAM - Société de Menuiserie\nTél: 98920969/56100055 | Email: ste.menuiserie.bam@gmail.com | Tunis, Tunisia';
    worksheet.getCell('B1').font = { size: 12, bold: true, color: { argb: 'FF1F4E79' } };
    worksheet.getCell('B1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

    // OUTER RECTANGLE: A4 to H13 - Border around the entire information section
    for (let row = 4; row <= 13; row++) {
      for (let col = 1; col <= 8; col++) {
        const cell = worksheet.getCell(row, col);
        
        // Add border only to the outer edges of the rectangle
        const border = {};
        if (row === 4) border.top = { style: 'medium', color: { argb: 'FF000000' } };
        if (row === 13) border.bottom = { style: 'medium', color: { argb: 'FF000000' } };
        if (col === 1) border.left = { style: 'medium', color: { argb: 'FF000000' } };
        if (col === 8) border.right = { style: 'medium', color: { argb: 'FF000000' } };
        
        if (Object.keys(border).length > 0) {
          cell.border = { ...cell.border, ...border };
        }
      }
    }

    // Add row heights
    worksheet.getRow(1).height = 25;
    worksheet.getRow(2).height = 25;
    worksheet.getRow(3).height = 25;

    // Document title (inside the rectangle)
    worksheet.mergeCells('A5:G5');
    worksheet.getCell('A5').value = 'FACTURE';
    worksheet.getCell('A5').font = { size: 20, bold: true, color: { argb: 'FF1F4E79' } };
    worksheet.getCell('A5').alignment = { horizontal: 'center' };

    // Get facture number
    const factureNumber = facture.factureId;
    
    // RECTANGLE 1: Facture info (A7:B8) - COMPACT
    worksheet.getCell('A7').value = `Facture N° ${factureNumber}`;
    worksheet.getCell('A7').font = { bold: true };
    worksheet.getCell('A8').value = `Facture valide 2 mois`;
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
    const createdDate = facture.createdAt || facture.dateCreated || new Date();
    worksheet.getCell('F7').value = `Date: ${new Date(createdDate).toLocaleDateString('fr-FR')}`;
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

    // RECTANGLE 3: Client Information (A11:B12) - More compact format
    worksheet.getCell('A11').value = `Client: ${facture.client_name}`;
    worksheet.getCell('A11').font = { bold: false };
    worksheet.getCell('A12').value = `Adresse: ${facture.client_address}`;

    // Add rectangle border around client info (A11:B12) - UPDATED to B12 instead of B13
    for (let row = 11; row <= 12; row++) {
      for (let col = 1; col <= 2; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: row === 11 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 12 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 2 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFEF7E0' }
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
      ['Total H.T:', facture.totalHT || 0],
      ['FODEC (1%):', (facture.totalHT || 0) * 0.01],
      ['Net à payer H.T:', ((facture.totalHT || 0) * 1.01)],
      ['Total TVA:', facture.totalTVA || 0],
      ['Droit de timbre:', facture.droitTimbre || 1.0],
      ['TOTAL T.T.C:', facture.totalTTC || 0]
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
    const totalTTC = facture.totalTTC || 0;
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
    
    
    // Signature section (moved down)
    const signatureRow = paymentRow + 2;
    worksheet.getCell(`A${signatureRow}`).value = 'Signature et cachet:';
    worksheet.getCell(`A${signatureRow}`).font = { bold: true };

    worksheet.getCell(`F${signatureRow}`).value = 'Signature client:';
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