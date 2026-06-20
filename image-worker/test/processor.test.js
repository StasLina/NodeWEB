jest.mock('sharp', () => {
  const mockChain = {
    resize: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    composite: jest.fn().mockReturnThis(),
    toFile: jest.fn().mockResolvedValue({}),
  };
  return jest.fn(() => mockChain);
});

jest.mock('mongoose', () => {
  const mockModel = {
    findOne: jest.fn(),
    create: jest.fn(),
  };
  const mockDoc = {
    save: jest.fn(),
  };
  return {
    connect: jest.fn().mockResolvedValue(undefined),
    model: jest.fn(() => mockModel),
    Schema: class {},
    mockModel,
    mockDoc,
  };
});

jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  existsSync: jest.fn(() => true),
  mkdirSync: jest.fn(),
}));

const sharp = require('sharp');
const fs = require('fs');
const mongoose = require('mongoose');

describe('Image Processor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.UPLOAD_DIR = '/tmp/uploads';
    process.env.WATERMARK_TEXT = 'TestWatermark';
  });

  it('should process image and update status to ready', async () => {
    const { processImage } = require('../src/processor/image-processor');

    const mockImageRecord = {
      _id: 'img-1',
      filename: 'test.jpg',
      status: 'processing',
      save: jest.fn().mockResolvedValue(undefined),
    };

    mongoose.mockModel.findOne.mockResolvedValue(mockImageRecord);

    const result = await processImage({
      filename: 'test.jpg',
      originalName: 'test.jpg',
      type: 'course-cover',
      path: '/tmp/uploads/original/test.jpg',
    });

    expect(sharp).toHaveBeenCalledWith('/tmp/uploads/original/test.jpg');
    expect(result.status).toBeUndefined();
    expect(result.processedPath).toContain('processed/processed_test.jpg');
    expect(mockImageRecord.status).toBe('ready');
    expect(mockImageRecord.save).toHaveBeenCalled();
  });

  it('should create image record if not exists', async () => {
    const { processImage } = require('../src/processor/image-processor');

    mongoose.mockModel.findOne.mockResolvedValue(null);
    mongoose.mockModel.create.mockResolvedValue({});

    const result = await processImage({
      filename: 'new.jpg',
      originalName: 'new.jpg',
      type: 'lesson-image',
      path: '/tmp/uploads/original/new.jpg',
    });

    expect(mongoose.mockModel.create).toHaveBeenCalled();
    expect(result.filename).toBe('new.jpg');
  });

  it('should apply resize, jpeg compression and watermark composite', async () => {
    const { processImage } = require('../src/processor/image-processor');
    mongoose.mockModel.findOne.mockResolvedValue(null);
    mongoose.mockModel.create.mockResolvedValue({});

    await processImage({
      filename: 'photo.jpg',
      originalName: 'photo.jpg',
      type: 'course-cover',
      path: '/tmp/uploads/original/photo.jpg',
    });

    const sharpMock = sharp();
    expect(sharpMock.resize).toHaveBeenCalledWith(1200, 1200, { fit: 'inside', withoutEnlargement: true });
    expect(sharpMock.jpeg).toHaveBeenCalledWith({ quality: 80 });
    expect(sharpMock.composite).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ gravity: 'center' }),
      ]),
    );
    expect(sharpMock.toFile).toHaveBeenCalled();
  });
});
